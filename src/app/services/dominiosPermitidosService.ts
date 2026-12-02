/**
 * Servicio y store de los hosts permitidos para el frontend.
 * Qué hace: pide a GET /api/seguridad/dominios-permitidos la lista de hosts (API propia + integraciones de uso frontend),
 * la guarda en un store de módulo (una sola petición compartida, sin polling) y se la entrega a la guardia de hosts salientes
 * del cliente HTTP único (api.ts). Por qué: así el navegador solo llama a dominios parametrizados en `apisdominios`.
 * Qué invalida: el evento de ventana `mabs:dominios-invalidados` (lo emite el servicio de socket cuando el backend publica
 * DOMINIOS_INVALIDADOS) descarta la lista; la siguiente petición saliente la vuelve a consultar. No guarda nada en storage.
 * EN: Service and store of the hosts the frontend may call; invalidated by the DOMINIOS_INVALIDADOS socket event.
 */
import { apiFetchPublic } from './api';
import { registrarProveedorHostsPermitidos } from './comun/guardiaHostSaliente';
import { DOMINIOS_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

/** Respuesta del endpoint de hosts permitidos. EN: Allowed-hosts endpoint response. */
export interface DominiosPermitidosRespuesta {
    ok?: boolean;
    hosts?: string[];
    version?: string;
}

/** Tiempo máximo de espera de la lista antes de dejar pasar la petición (fail-open). EN: Max wait before failing open. */
const ESPERA_MAXIMA_MS = 4_000;

let hosts: string[] | null = null;
let version: string | null = null;
let enVuelo: Promise<string[] | null> | null = null;
let instalado = false;

/** Consulta la lista al backend (ruta pública parametrizada en BD). Devuelve null si no se pudo obtener. EN: Fetches the list; null on failure. */
export const consultarDominiosPermitidos = async (): Promise<DominiosPermitidosRespuesta | null> => {
    try {
        const data = await apiFetchPublic('/api/seguridad/dominios-permitidos', { method: 'GET', proposito: 'sesion' });
        return data && Array.isArray(data.hosts) ? (data as DominiosPermitidosRespuesta) : null;
    } catch {
        return null;
    }
};

/**
 * Hosts permitidos en memoria; si no hay, los consulta una sola vez (las llamadas concurrentes comparten la petición).
 * Con la lista no disponible devuelve null (la guardia deja pasar).
 * EN: In-memory allowed hosts, fetched once on demand.
 */
export const obtenerHostsPermitidos = (): Promise<string[] | null> => {
    if (hosts) return Promise.resolve(hosts);
    if (!enVuelo) {
        const carga = consultarDominiosPermitidos().then((respuesta) => {
            if (respuesta) {
                hosts = respuesta.hosts ?? [];
                version = respuesta.version ?? null;
            }
            return hosts;
        }).finally(() => { enVuelo = null; });
        const limite = new Promise<null>((resolver) => setTimeout(() => resolver(null), ESPERA_MAXIMA_MS));
        enVuelo = Promise.race([carga, limite]);
    }
    return enVuelo;
};

/** Descarta la lista para que la próxima petición saliente la vuelva a consultar. EN: Drops the cached list. */
export const invalidarDominiosPermitidos = (): void => {
    hosts = null;
    version = null;
};

/** Versión (hash) de la lista cargada, o null. EN: Loaded list version, or null. */
export const versionDominiosPermitidos = (): string | null => version;

/**
 * Conecta la guardia del cliente HTTP con este store y se suscribe a la invalidación por socket. Idempotente.
 * Se llama una vez al arrancar la app (main.tsx). Devuelve la función que lo desinstala (pruebas).
 * EN: Wires the HTTP-client guard to this store and subscribes to socket invalidation; idempotent.
 */
export const instalarGuardiaDominios = (): (() => void) => {
    if (typeof window === 'undefined') return () => undefined;
    if (!instalado) {
        instalado = true;
        registrarProveedorHostsPermitidos(obtenerHostsPermitidos);
        window.addEventListener(DOMINIOS_BROWSER_EVENT, invalidarDominiosPermitidos);
    }
    return () => {
        instalado = false;
        registrarProveedorHostsPermitidos(null);
        window.removeEventListener(DOMINIOS_BROWSER_EVENT, invalidarDominiosPermitidos);
        invalidarDominiosPermitidos();
    };
};
