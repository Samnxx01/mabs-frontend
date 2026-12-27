import { actualizarAutoVinculoDesdeRespuesta } from '@/app/services/autoVinculoEstado';
import { invalidateSplashLogoCache } from './splashLogoCache';
import axios, { type AxiosResponse, type Method } from 'axios';
import { emitirErrorApiReportable, esStatusReportable } from '@/app/services/reporteErrorBus';
import { registrarRedireccion, registrarRechazo403 } from '@/app/router/redireccionDiagnostico';
import { reportarPeticionLentaFrontend } from '@/app/observability/newRelicBrowser';
import { guardarAvisoRedireccion } from '@/app/services/avisoRedireccion';
import { validarHostSaliente } from '@/app/services/comun/guardiaHostSaliente';
import { grabarConsumo, getCadenaComponentes, getVistaConsumidoraActual } from '@/app/services/grabadoraEndpoints';
import {
    AUTH_COOKIE_MODE,
    TOKEN_CENTINELA,
    getAuthToken,
    getCsrfToken,
    guardarCsrfToken,
    haySesion,
    limpiarSesion,
} from '@/app/services/sesionService';
import { registrarCacheSesion } from '@/app/services/sesion/cachesSesion';

/**
 * Lee una propiedad de un valor desconocido sin lanzar (undefined si no es objeto).
 * Local a propósito: las pruebas cargan este módulo aislado, sin resolver imports.
 */
const leerProp = (valor: unknown, clave: string): unknown =>
    valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>)[clave] : undefined;

declare module 'axios' {
    // El parámetro `D` debe llamarse igual que en axios para que la declaración se fusione.
    // El `= any` replica la declaración original de axios; cambiarlo impediría fusionar la interfaz.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
    export interface AxiosRequestConfig<D = any> { mabsProposito?: 'pantalla' | 'sesion'; }
}

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Umbral para reportar a New Relic una petición lenta (evento PeticionLentaFrontend). */
const UMBRAL_PETICION_LENTA_MS = 60_000;

export type ResponseType = 'raw' | string;
export type ApiHeaders = Record<string, string>;

/**
 * Tipo por defecto de la respuesta de piFetch/piFetchPublic: el cuerpo JSON (o Response con esponseType: 'raw',
 * o 
ull si no hay cuerpo) cuya forma real depende del endpoint y la fija cada servicio con su propio tipo.
 * Un servicio que conoce la forma la declara con piFetch<TipoReal>(...); sin genérico se conserva el comportamiento abierto.
 * Es el ÚNICO ny de la capa HTTP: una interfaz abierta ([clave: string]: unknown) rompe a los cientos de consumidores
 * que leen campos anidados sin estrechar, así que el ny se concentra aquí en un alias nombrado y documentado.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- única respuesta abierta de la capa HTTP; ver JSDoc del alias
export type RespuestaApiAbierta = any;

export type ApiOptions = Omit<RequestInit, 'body' | 'headers'> & {
    body?: unknown;
    headers?: ApiHeaders;
    responseType?: ResponseType;
    useAuth?: boolean;
    /** Revalidaciones globales: no pertenecen a una pantalla ni abren el modal de reporte. */
    proposito?: 'pantalla' | 'sesion';
    logoutOn401?: boolean;
    /** Módulo/componente afectado si la petición falla; se muestra en el modal de reporte de errores. */
    modulo?: string;
};

/**
 * Avisa al modal de reporte cuando una petición termina en 500+ o 409. Ignora el propio endpoint de reportes
 * (evita bucles) y las peticiones anónimas, porque reportar exige sesión.
 * EN: Notifies the error report modal for 5xx/409 responses.
 */
const notificarErrorReportable = (
    endpoint: string,
    metodo: string | undefined,
    status: number,
    mensajeServidor: string,
    data: unknown,
    headers: Record<string, unknown> | undefined,
    modulo: string | undefined,
    useAuth: boolean,
    contexto: { proposito?: 'pantalla' | 'sesion'; sesionDisponible: boolean; ruta: string },
): void => {
    if (contexto.proposito === 'sesion' || !contexto.sesionDisponible || !esStatusReportable(status)) return;
    const path = String(endpoint || '').split('?')[0];
    if (path.includes('/reportes-error')) return;
    const requestId = String(leerProp(data, 'requestId') || headers?.['x-request-id'] || '');
    emitirErrorApiReportable({
        endpoint: path,
        metodo: String(metodo || 'GET').toUpperCase(),
        status,
        mensajeServidor: String(mensajeServidor || '').slice(0, 500),
        requestId,
        modulo: String(modulo || ''),
        ruta: contexto.ruta,
        ambitoApi: useAuth ? 'PRIVADA' : 'PUBLICA',
    });
};

/** Catálogos públicos: no requieren contexto de pantalla SPA. */
const PUBLIC_SECURITY_ROUTE_ENDPOINTS = [
    '/seguridad/rutas/listarRutas/public',
];

const isPublicSecurityRouteEndpoint = (endpoint: string): boolean => {
    const path = String(endpoint || '').split('?')[0];
    return PUBLIC_SECURITY_ROUTE_ENDPOINTS.some((fragment) => path.includes(fragment));
};

export const HYBRID_SPA_PATH_STORAGE_KEY = 'mabs_hybrid_spa_path';

const HYBRID_SPA_PATH_BLOCKLIST = [
    /^\/public\/render\/login/i,
    /^\/login\/?$/i,
    /^\/public\/render\/registro/i,
    /^\/registro\/?$/i,
];

/** Pantallas admin/HYBRID donde el backend resuelve el formulario por path SPA. */
export const isHybridSpaFrontendPath = (pathname: string): boolean => {
    const path = String(pathname || '').trim();
    if (!path) return false;
    const lower = path.toLowerCase();
    if (HYBRID_SPA_PATH_BLOCKLIST.some((re) => re.test(lower))) return false;
    return (
        /^\/admin(\/|$)/i.test(path)
        || /\/dinamic\//i.test(lower)
        || /\/rutas\//i.test(lower)
        || /^\/public\/render\/admin/i.test(lower)
    );
};

export const persistHybridSpaPath = (pathname?: string): void => {
    if (typeof window === 'undefined') return;
    const path = String(pathname || window.location?.pathname || '').trim();
    if (path && isHybridSpaFrontendPath(path)) {
        sessionStorage.setItem(HYBRID_SPA_PATH_STORAGE_KEY, path);
    }
};

export const clearHybridSpaPath = (): void => {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(HYBRID_SPA_PATH_STORAGE_KEY);
};

const isBlockedHybridSpaPath = (pathname: string): boolean => {
    const lower = String(pathname || '').trim().toLowerCase();
    return Boolean(lower && HYBRID_SPA_PATH_BLOCKLIST.some((re) => re.test(lower)));
};

export const getHybridSpaFrontendPath = (): string => {
    if (typeof window === 'undefined') return '';
    const current = String(window.location?.pathname || '').trim();
    // En login/registro no reutilizar ruta admin guardada (evita listarRutas/admin sin JWT).
    if (isBlockedHybridSpaPath(current)) return '';
    if (current && isHybridSpaFrontendPath(current)) return current;
    const stored = String(sessionStorage.getItem(HYBRID_SPA_PATH_STORAGE_KEY) || '').trim();
    if (stored && !isBlockedHybridSpaPath(stored)) return stored;
    return '';
};

/** Sin JWT en pantalla HYBRID: no enviar token ni forzar logout en 401. */
export const resolveSeguridadRutasFetchOptions = (): Pick<ApiOptions, 'useAuth' | 'logoutOn401'> => {
    const hasToken = haySesion();
    return {
        useAuth: hasToken,
        logoutOn401: hasToken,
    };
};

const resolveSpaContext = (endpoint: string): string => {
    if (typeof window === 'undefined') return '';
    if (!endpoint.includes('/seguridad/rutas/')) return '';
    if (isPublicSecurityRouteEndpoint(endpoint)) return '';
    const resolved = getHybridSpaFrontendPath();
    if (resolved) return resolved;
    return String(sessionStorage.getItem(HYBRID_SPA_PATH_STORAGE_KEY) || '').trim();
};

/** Las cabeceras HTTP solo admiten ASCII; un nombre con tildes haría fallar la petición completa. */
const esNombreEnviable = (nombre: string): boolean => /^[A-Za-z][A-Za-z0-9_]*$/.test(nombre);

const buildSafeHeaders = (
    headers: ApiHeaders | undefined,
    useAuth: boolean,
    token: string | null,
    spaFrontendPath = ''
): ApiHeaders => {
    const safeHeaders: ApiHeaders = {
        'Content-Type': 'application/json',
        ...(headers || {}),
    };

    if (useAuth && token && token !== TOKEN_CENTINELA) {
        safeHeaders['metasploit'] = token;
        safeHeaders['Authorization'] = `Bearer ${token}`;
    } else {
        delete safeHeaders['metasploit'];
        delete safeHeaders['Authorization'];
        delete safeHeaders['x-token'];
        for (const key of Object.keys(safeHeaders)) {
            if (['authorization', 'metasploit', 'x-token', 'x-csrf-token'].includes(key.toLowerCase())) delete safeHeaders[key];
        }
    }

    // Token de referido (checkout membresía): conservar aunque useAuth sea false.
    const referidosHeader = String(headers?.referidos || '').trim();
    if (referidosHeader) {
        safeHeaders.referidos = referidosHeader;
    }

    // Vista desde la que se consume la API: el backend la usa para registrar APIs nuevas (el Referer cross-site llega sin ruta).
    if (typeof window !== 'undefined') {
        safeHeaders['x-mabs-vista'] = getVistaConsumidoraActual();
        const componentes = getCadenaComponentes().filter(esNombreEnviable).join(',');
        if (componentes) safeHeaders['x-mabs-componente'] = componentes;
    }

    if (spaFrontendPath) {
        safeHeaders['x-mabs-frontend-path'] = spaFrontendPath;
    } else {
        delete safeHeaders['x-mabs-frontend-path'];
    }

    return safeHeaders;
};

// En producción (build) VITE_API_URL apunta a Render.
// En dev, el proxy de Vite redirige /api → localhost:8080, así que API_ORIGIN debe ser vacío.
const API_ORIGIN = import.meta.env.PROD
    ? (import.meta.env.VITE_API_URL ?? '').replace(/\/api\/?$/, '')
    : '';

const buildAbsoluteUrl = (endpoint: string): string => {
    if (API_ORIGIN && endpoint.startsWith('/api')) {
        return `${API_ORIGIN}${endpoint}`;
    }
    return endpoint;
};

/**
 * Instancia central de axios: apiFetch y las peticiones que no pasan por apiFetch
 * (Wompi, TRM, descargas blob, headers especiales) importan esta misma instancia.
 * No agregar aquí interceptores que inyecten credenciales: también la usan APIs externas.
 */
export const axiosClient = axios.create();

/** Tiempo límite de las consultas (ver RENDIMIENTO.md). */
const TIMEOUT_LECTURA_MS = 30_000;

/** true si la URL es de la API propia (relativa o del origen configurado); nunca para APIs externas (Wompi, TRM…). */
const esUrlApiPropia = (url?: string): boolean => {
    const u = String(url || '');
    if (u.startsWith('/api')) return true;
    return Boolean(API_ORIGIN) && u.startsWith(API_ORIGIN);
};

// Guardia de hosts: toda petición a un host que no es la API propia debe estar en la lista de dominios permitidos
// (GET /api/seguridad/dominios-permitidos, cacheada y refrescada por el evento de socket DOMINIOS_INVALIDADOS).
// Si no lo está, el interceptor rechaza con HostNoPermitidoError ANTES de que la petición salga del navegador.
axiosClient.interceptors.request.use(async (config) => {
    const origenesPropios = [API_ORIGIN, typeof window !== 'undefined' ? window.location.origin : ''];
    await validarHostSaliente(String(config.url ?? ''), origenesPropios);
    return config;
});

// Peticiones directas con axiosClient a la API propia: en modo cookie viajan con la cookie de sesión y el doble
// envío CSRF cuando modifican datos. Las APIs externas no reciben credenciales.
axiosClient.interceptors.request.use((config) => {
    // Grabadora de endpoints por vista (alimenta la sincronización DIOS de todos los endpoints de la vista).
    if (esUrlApiPropia(config.url) && config.mabsProposito !== 'sesion') {
        if (typeof window !== 'undefined' && !config.headers.has('x-mabs-vista')) {
            config.headers.set('x-mabs-vista', getVistaConsumidoraActual());
            const componentes = getCadenaComponentes().filter(esNombreEnviable).join(',');
            if (componentes) config.headers.set('x-mabs-componente', componentes);
        }
        grabarConsumo(config.method, config.url, String(config.headers.get('x-mabs-vista') || getVistaConsumidoraActual()));
    }
    if (AUTH_COOKIE_MODE && esUrlApiPropia(config.url) && config.withCredentials !== false) {
        config.withCredentials = true;
        const metodo = String(config.method || 'get').toUpperCase();
        if (!METODOS_SEGUROS.has(metodo)) {
            const csrf = getCsrfToken();
            if (csrf) config.headers.set('x-csrf-token', csrf);
        }
    }
    return config;
});

axiosClient.interceptors.response.use((respuesta) => {
    if (AUTH_COOKIE_MODE && esUrlApiPropia(respuesta.config?.url)) {
        guardarCsrfToken(respuesta.headers?.['x-csrf-token'] as string | undefined);
    }
    return respuesta;
});

const toResponseHeaders = (headers: AxiosResponse['headers']): Headers => {
    const result = new Headers();
    Object.entries(headers || {}).forEach(([key, value]) => {
        if (typeof value === 'string') result.set(key, value);
    });
    return result;
};

/** Statuses donde Response no admite body (evita TypeError al construirlo). */
const NULL_BODY_STATUSES = [101, 204, 205, 304];

const apiFetchDirecto = async (
    endpoint: string,
    options: ApiOptions = {}
): Promise<RespuestaApiAbierta> => {
    const token: string | null = getAuthToken();
    const useAuth: boolean = options.useAuth ?? true;
    const contextoReporte = { proposito: options.proposito, sesionDisponible: haySesion(), ruta: getVistaConsumidoraActual() };

    const logoutOn401: boolean = options.logoutOn401 ?? Boolean(token);
    const requestOptions: ApiOptions = { ...options };
    const spaFrontendPath = resolveSpaContext(endpoint);

    requestOptions.headers = buildSafeHeaders(requestOptions.headers, useAuth, token, spaFrontendPath);
    if (options.proposito === 'sesion') {
        delete requestOptions.headers['x-mabs-vista'];
        delete requestOptions.headers['x-mabs-componente'];
        delete requestOptions.headers['x-mabs-frontend-path'];
    }

    // Modo cookie: el login no devuelve el token en el cuerpo y las peticiones que modifican datos llevan el CSRF.
    if (AUTH_COOKIE_MODE) {
        (requestOptions.headers as ApiHeaders)['x-auth-mode'] = 'cookie';
        // El navegador adjunta la cookie en peticiones del mismo origen (proxy) aunque useAuth sea false:
        // se pide explícitamente al backend ignorarla para que la consulta sea realmente anónima.
        if (!useAuth && !endpoint.includes('/login/')) {
            (requestOptions.headers as ApiHeaders)['x-sin-sesion'] = '1';
        }
        const metodoPeticion = String(requestOptions.method ?? 'GET').toUpperCase();
        const csrf = getCsrfToken();
        if (useAuth && csrf && !METODOS_SEGUROS.has(metodoPeticion)) {
            (requestOptions.headers as ApiHeaders)['x-csrf-token'] = csrf;
        }
    }

    if (requestOptions.body && !(requestOptions.body instanceof FormData)) {
        requestOptions.body = JSON.stringify(requestOptions.body);
    }

    if (requestOptions.body instanceof FormData) {
        delete (requestOptions.headers as ApiHeaders)['Content-Type'];
    }

    const inicioMs = performance.now();
    let statusRespuesta: number | 'SIN_RESPUESTA' = 'SIN_RESPUESTA';

    try {
        const axiosResponse: AxiosResponse = await axiosClient.request({
            url: buildAbsoluteUrl(endpoint),
            mabsProposito: options.proposito,
            method: (requestOptions.method ?? 'GET') as Method,
            headers: requestOptions.headers,
            data: requestOptions.body,
            signal: requestOptions.signal ?? undefined,
            // Solo consultas: cortar una escritura o una descarga haría parecer fallido algo que el servidor sí completa.
            timeout: String(requestOptions.method ?? 'GET').toUpperCase() === 'GET' && requestOptions.responseType !== 'raw' ? TIMEOUT_LECTURA_MS : 0,
            timeoutErrorMessage: 'El servidor tardó demasiado en responder. Intenta de nuevo.',
            // En modo cookie la sesión viaja en una cookie HttpOnly; sin useAuth la petición va anónima (sin cookie).
            // El login (useAuth por defecto) sí la necesita para recibirla.
            withCredentials: AUTH_COOKIE_MODE && (useAuth || endpoint.includes('/login/') || endpoint === '/api/registro/logout'),
            responseType: requestOptions.responseType === 'raw' ? 'blob' : 'text',
            // apiFetch decide parseo y errores según status/content-type: sin transform ni throw de axios.
            transformResponse: (data) => data,
            validateStatus: () => true,
        });

        // El backend entrega el token CSRF por cabecera al abrir sesión (y al repararlo): se guarda para el doble envío.
        guardarCsrfToken(axiosResponse.headers?.['x-csrf-token'] as string | undefined);
        actualizarAutoVinculoDesdeRespuesta(axiosResponse.headers?.['x-mabs-autovinculo-activo']);
        const status = axiosResponse.status;
        const responseOk = status >= 200 && status < 300;
        statusRespuesta = status;

        // Verificar si es 401 Unauthorized en endpoints autenticados
        if (status === 401) {
            console.error('[API 401] Petición rechazada', {
                endpoint,
                urlFinal: buildAbsoluteUrl(endpoint),
                metodo: requestOptions.method ?? 'GET',
                rutaSpa: typeof window !== 'undefined' ? window.location.pathname : '',
                tokenPresente: Boolean(token),
                logoutOn401,
                respuesta: axiosResponse.data,
            });
        }
        // 403: el cuerpo trae el motivo del motor de acceso (herencia, techo, política, principal…).
        // La consola del navegador pasa por `consolaPrivada` (lista permitida): solo salen status, método y el código
        // de motivo conocido. El detalle completo (endpoint, cuerpo) se guarda sin filtrar solo en memoria y se lee
        // desde la consola con:  mabsDiagnostico.ultimo403()
        if (status === 403) {
            let motivoCodigo: unknown = null;
            try {
                const cuerpo = typeof axiosResponse.data === 'string' ? JSON.parse(axiosResponse.data) : axiosResponse.data;
                motivoCodigo = cuerpo?.motivo ?? cuerpo?.code ?? null;
            } catch { /* el cuerpo no es JSON: el texto completo queda en el detalle guardado */ }
            console.warn('[ACCESO-DENEGADO]', { status, metodo: requestOptions.method ?? 'GET', motivo: motivoCodigo });
            registrarRechazo403({
                endpoint,
                metodo: requestOptions.method ?? 'GET',
                rutaSpa: typeof window !== 'undefined' ? window.location.pathname : '',
                respuesta: axiosResponse.data,
            });
        }
        // El backend niega todo acceso privado a una cuenta sin rol ni tenant: se cierra la sesión local para que
        // no pueda quedarse en una ruta privada (aunque la llamada tenga logoutOn401 en false).
        const cuentaSinAlcance = status === 403 && useAuth && typeof axiosResponse.data === 'string'
            && axiosResponse.data.includes('USUARIO_SIN_ROL_NI_TENANT');
        if (cuentaSinAlcance || (status === 401 && useAuth && logoutOn401)) {
            invalidateSplashLogoCache();
            localStorage.removeItem('user');
            limpiarSesion();
            clearHybridSpaPath();
            // Limpiar caches de sesión para que el próximo login no restaure rutas stale.
            // No importamos routeService (dep circular), borramos el key directamente.
            localStorage.removeItem('mabs_private_home_route');
            const sesionRevocada = typeof axiosResponse.data === 'string' && axiosResponse.data.includes('SESSION_REVOKED');
            guardarAvisoRedireccion(
                cuentaSinAlcance
                    ? 'Tu usuario no tiene rol ni tenant asignado. Contacta al administrador.'
                    : sesionRevocada
                        ? 'Un administrador cerró tu sesión. Inicia sesión nuevamente.'
                        : 'Tu sesión expiró o ya no es válida. Inicia sesión nuevamente.',
            );
            registrarRedireccion(cuentaSinAlcance ? 'api-403-cuenta-sin-rol-ni-tenant' : 'api-401-sesion-invalida', {
                endpoint,
                metodo: requestOptions.method ?? 'GET',
                sesionRevocada,
            }, '/public/render/home');
            window.location.href = '/public/render/home';
            throw new Error('Sesion expirada. Por favor inicia sesion nuevamente.');
        }

        // Afiliado/invitado sin permisos sincronizados: ninguna pantalla autenticada puede cargar, así que se
        // lleva al inicio público (si ya está en él no se redirige: evita bucles de recarga).
        // Solo ese caso: un 403 «fuera del marco» de una API concreta (imagen, dirección…) no debe sacar al usuario
        // de la pantalla en la que está; la pantalla maneja ese fallo puntual.
        if (status === 403 && useAuth && typeof axiosResponse.data === 'string'
            && /pendientes de sincronizacion/i.test(axiosResponse.data)
            && typeof window !== 'undefined' && window.location.pathname !== '/public/render/home') {
            registrarRedireccion('api-403-permisos-pendientes', {
                endpoint,
                metodo: requestOptions.method ?? 'GET',
            }, '/public/render/home');
            window.location.href = '/public/render/home';
        }

        if (requestOptions.responseType === 'raw') {
            if (!responseOk) {
                // El mensaje sigue siendo el statusText; lo que dijo el servidor viaja aparte (aditivo).
                const errorRaw = new Error(axiosResponse.statusText || 'Error de red en respuesta raw') as Error & {
                    status?: number; msgServidor?: string; codigo?: string;
                };
                errorRaw.status = status;
                try {
                    const cuerpoRaw: unknown = axiosResponse.data;
                    const texto = typeof cuerpoRaw === 'string' ? cuerpoRaw
                        : typeof Blob !== 'undefined' && cuerpoRaw instanceof Blob ? await cuerpoRaw.text() : '';
                    const json: unknown = JSON.parse(texto);
                    const msg = leerProp(json, 'msg') || leerProp(json, 'message');
                    if (typeof msg === 'string') errorRaw.msgServidor = msg;
                    if (leerProp(json, 'codigo')) errorRaw.codigo = String(leerProp(json, 'codigo'));
                } catch { /* cuerpo vacío o no JSON: queda el statusText */ }
                throw errorRaw;
            }
            // Compatibilidad: los consumidores de 'raw' esperan un Response (.ok, .blob(), .text(), .json()).
            return new Response(NULL_BODY_STATUSES.includes(status) ? null : axiosResponse.data, {
                status,
                statusText: axiosResponse.statusText,
                headers: toResponseHeaders(axiosResponse.headers),
            });
        }

        const contentTypeHeader = axiosResponse.headers?.['content-type'];
        const contentType: string | null = typeof contentTypeHeader === 'string' ? contentTypeHeader : null;
        if (!contentType || !contentType.includes('application/json')) {
            if (!responseOk) {
                notificarErrorReportable(endpoint, requestOptions.method, status,
                    axiosResponse.statusText || 'Error de red', null, axiosResponse.headers as Record<string, unknown>,
                    requestOptions.modulo, useAuth, contextoReporte);
                throw new Error(axiosResponse.statusText || 'Error de red');
            }
            return null;
        }

        const rawBody: unknown = axiosResponse.data;
        const data: unknown = typeof rawBody === 'string'
            ? (rawBody ? JSON.parse(rawBody) : null)
            : rawBody;

        if (!responseOk) {
            const msgField = leerProp(data, 'msg');
            const msgFromObject =
                msgField && typeof msgField === 'object'
                    ? leerProp(msgField, 'msg') || leerProp(msgField, 'detalle') || leerProp(msgField, 'message')
                    : null;
            const backendMsg =
                (typeof msgField === 'string' ? msgField : msgFromObject) ||
                leerProp(data, 'detalle') ||
                leerProp(data, 'message') ||
                leerProp(data, 'error') ||
                (Array.isArray(leerProp(data, 'errors'))
                    ? (leerProp(data, 'errors') as unknown[]).map((e: unknown) => leerProp(e, 'msg') || leerProp(e, 'message') || String(e)).join(' | ')
                    : null) ||
                (typeof data === 'object' ? JSON.stringify(data) : String(data));
            const err = new Error(`[${status}] ${backendMsg}`) as Error & {
                status?: number;
                tipoError?: string;
                detalle?: string;
                codigo?: string;
                errores?: Array<{ codigo?: string; mensaje?: string }>;
                data?: unknown;
            };
            // Aditivo: algunos errores traen el recurso afectado (p. ej. la factura ya emitida en un 409).
            if (leerProp(data, 'data') !== undefined) err.data = leerProp(data, 'data');
            notificarErrorReportable(endpoint, requestOptions.method, status, String(backendMsg),
                data, axiosResponse.headers as Record<string, unknown>, requestOptions.modulo, useAuth, contextoReporte);
            err.status = status;
            if (leerProp(data, 'tipoError')) err.tipoError = String(leerProp(data, 'tipoError'));
            if (leerProp(data, 'detalle')) err.detalle = String(leerProp(data, 'detalle'));
            // Aditivo: códigos estables del backend (DIAN_*, TRANSICION_*) para que cada service los traduzca.
            if (leerProp(data, 'codigo')) err.codigo = String(leerProp(data, 'codigo'));
            else if (leerProp(data, 'codigoError')) err.codigo = String(leerProp(data, 'codigoError'));
            const errores = leerProp(data, 'errores');
            if (Array.isArray(errores)) err.errores = errores;
            throw err;
        }

        return data;
    } catch (error: unknown) {
        console.error(`Error en peticion a ${endpoint}:`, leerProp(error, 'message'));
        throw error;
    } finally {
        const duracionMs = Math.round(performance.now() - inicioMs);
        if (duracionMs >= UMBRAL_PETICION_LENTA_MS) {
            reportarPeticionLentaFrontend({
                endpoint: String(endpoint).split('?')[0],
                metodo: String(requestOptions.method || 'GET').toUpperCase(),
                status: statusRespuesta,
                duracionMs,
                paginaSpa: typeof window !== 'undefined' ? String(window.location?.pathname || '') : '',
            });
        }
    }
};

/** GET idénticos en vuelo: comparten una sola petición (no hay TTL; al resolverse, la siguiente llamada va al servidor). */
const getsEnVuelo = new Map<string, Promise<unknown>>();
// En modo cookie la llave no distingue usuarios: al cambiar de sesión nadie debe unirse a un GET de la anterior.
registrarCacheSesion(() => getsEnVuelo.clear());

/**
 * Misma firma y resultado que antes. Si varios componentes piden a la vez el mismo GET (mismo endpoint, sesión y
 * pantalla), solo sale una petición y todos reciben el resultado; cada llamador obtiene su propia copia del JSON
 * para que mutar la respuesta no afecte a los demás. Quedan fuera las peticiones con body, `signal` o `raw`.
 */
export const apiFetch = <T extends RespuestaApiAbierta = RespuestaApiAbierta>(
    endpoint: string,
    options: ApiOptions = {}
): Promise<T> => {
    const metodo = String(options.method ?? 'GET').toUpperCase();
    const compartible = metodo === 'GET' && !options.body && !options.signal && options.responseType !== 'raw';
    if (!compartible) return apiFetchDirecto(endpoint, options);

    // Tupla serializada: unir con un separador permitiría que dos combinaciones distintas produjeran la misma llave.
    const clave = JSON.stringify([
        metodo, endpoint, getAuthToken() ?? '', options.useAuth ?? true, options.logoutOn401 ?? '', options.proposito ?? 'pantalla',
        typeof window !== 'undefined' ? window.location.pathname : '',
        options.headers ?? {},
    ]);
    let enVuelo = getsEnVuelo.get(clave);
    if (!enVuelo) {
        const peticion: Promise<unknown> = apiFetchDirecto(endpoint, options)
            .finally(() => { if (getsEnVuelo.get(clave) === peticion) getsEnVuelo.delete(clave); });
        enVuelo = peticion;
        getsEnVuelo.set(clave, enVuelo);
    }
    return enVuelo.then((data) => (data && typeof data === 'object' && typeof structuredClone === 'function'
        ? structuredClone(data) : data)) as Promise<T>;
};

export const apiFetchPublic = async <T extends RespuestaApiAbierta = RespuestaApiAbierta>(
    endpoint: string,
    options: Omit<ApiOptions, 'useAuth' | 'logoutOn401'> = {}
): Promise<T> => {
    return apiFetch<T>(endpoint, {
        ...options,
        useAuth: false,
        logoutOn401: false,
    });
};
