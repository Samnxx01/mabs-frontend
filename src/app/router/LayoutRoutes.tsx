import { pageModules as _pageModules } from './pageModules';
import { Routes, Route, useLocation, useNavigate, Navigate, Outlet } from 'react-router-dom';
import { Component, useState, useEffect, useRef, ReactElement, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import MarcadorConsumoVista from './MarcadorConsumoVista';
import { registeredComponentRoute } from './registeredComponentRoute';
import {
    getAuthorizedRoutes,
    getPrivateHomeRoute,
    normalizeAdminRouteComponent,
    readCachedPrivateHomeRoute,
    clearSessionCaches,
} from '@/app/services/routeService';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { registrarRedireccion, reportarRedireccionPrevia } from '@/app/router/redireccionDiagnostico';
import {
    iniciarGraciaRedireccion,
    redireccionRutasSuprimida,
    REVERIFICACION_TRAS_GRACIA_MS,
} from '@/app/router/redireccionRutasGuard';
import { resolveCurrentRouteMenuTags } from '@/app/services/routesService';
import { useLoading } from '@/app/providers/LoadingProvider';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { persistHybridSpaPath } from '@/app/services/api';
import { toast } from 'react-toastify';
import { consumirAvisoRedireccion } from '@/app/services/avisoRedireccion';

import PublicLayout from '@/app/presentation/layouts/PublicLayout';
import AuthLayout from '@/app/presentation/layouts/AuthLayout';
const AdminLayout = lazy(() => import('@/app/presentation/layouts/AdminLayout'));
const MembershipRoutes = lazy(() => import('./MembershipRoutes').then((m) => ({ default: m.MembershipRoutes })));
import LoadingScreen from '@/app/presentation/components/common/LoadingScreen';

// Carga diferida para rutas especiales fuera del componentMap dinámico
const CambiarContrasenaProvisional = lazy(() => import('@/app/presentation/pages/cambiar-contrasena/CambiarContrasenaProvisional'));
const CuentaVerificadaMembresia = lazy(() => import('../presentation/pages/membership/CuentaVerificadaMembresia'));
const ActivacionCuenta = lazy(() => import('../presentation/pages/activar-cuenta/ActivaciónCuenta'));
const Perfil = lazy(() => import('@/app/presentation/pages/perfil/Perfil'));
const RecuperarContrasenaEntry = lazy(() => import('@/app/presentation/pages/recuperar-contrasena/RecuperarContrasenaEntry'));
const RecuperarContrasenaToken = lazy(() => import('@/app/presentation/pages/recuperar-contrasena/RecuperarContrasenaToken'));
const Home = lazy(() => import('@/app/presentation/pages/home/Home'));
const Productos = lazy(() => import('@/app/presentation/pages/productos/Productos'));
const Carrito = lazy(() => import('@/app/presentation/pages/carrito/Carrito'));
const Checkout = lazy(() => import('@/app/presentation/pages/checkout/Checkout'));
const DetalleProducto = lazy(() => import('@/app/presentation/pages/producto/DetalleProducto'));
const DynamicRouteFallback = lazy(() => import('@/app/presentation/pages/admin/DynamicRouteFallback'));
const EstadoSistema = lazy(() => import('@/app/presentation/pages/admin/EstadoSistema'));
const AuditoriaCrudPage = lazy(() => import('@/app/presentation/pages/admin/AuditoriaCrudPage'));
import { reportarErrorFrontend } from '@/app/observability/newRelicBrowser';

// —— Dynamic component map via Vite glob —————————————————————
// Escanea TODOS los .tsx de pages/ y components/admin/ automáticamente.
// Al agregar un nuevo componente, se registra solo con el nombre del archivo.
type ComponentMapType = Record<string, React.LazyExoticComponent<any>>;

const buildComponentMap = (): ComponentMapType => {
    const map: ComponentMapType = {};

    // 1. Registro automático por nombre de archivo con lazy loading
    for (const [filePath, mod] of Object.entries(_pageModules)) {
        const match = filePath.match(/\/([^/]+)\.tsx$/);
        if (match?.[1]) {
            const baseName = match[1];
            map[baseName] = lazy(() =>
                mod().then((m: Record<string, React.ComponentType<any> | undefined>) => {
                    const Comp = m.default ?? m[baseName];
                    if (!Comp) {
                        console.warn(
                            `[componentMap] "${baseName}" no tiene default ni export nombrado — ${filePath}`,
                        );
                        const Fallback = (): ReactElement => (
                            <div className="p-4 text-sm text-destructive">
                                Componente no disponible: {baseName}
                            </div>
                        );
                        return { default: Fallback };
                    }
                    return { default: Comp };
                }),
            );
        }
    }

    // 2. Aliases: nombres alternativos usados en la BD de rutas
    //    Solo agregar cuando el nombre en BD difiere del nombre del archivo.
    const aliases: Record<string, string> = {
        // Typos históricos en BD
        ParametrizacionCatalogTenant:  'ParametrizacionCatologTenant',
        TenantCorportativo:            'TenantCorporativo',
        tenantCorportativo:            'TenantCorporativo',
        tenantCorporativo:             'TenantCorporativo',
        parametrizacionMenu:           'ParametrizacionMenu',
        RouteUserMenuSettings:         'ParametrizacionMenu',
        TenantGobernanzaCentroModal:   'TenantGobernanzaCentroPage',
        envioCorreos:                  'EnvioCorreos',
        // Alias semántico
        ConfiguracionPerfil:           'Perfil',
        // Dashboard: el archivo se llama Dashboard pero la BD puede enviar DashboardAdmin
        DashboardAdmin:                'Dashboard',
        // Suite/Módulo "Usuarios" y "Administracion" usan GestionUsuarios como componente base
        Usuarios:                      'GestionUsuarios',
        Administracion:                'GestionUsuarios',
        // Productos: wrappers explícitos para público/privado
        ProductosAdmin:                'ProductosPrivado',
        ProductosPrivate:              'ProductosPrivado',
        ProductosPrivados:             'ProductosPrivado',
        GestionProductosAdmin:         'ProductosPrivado',
        PedidosAprobados:              'PedidosAprobadosCarrito',
        PedidosAprobadosCarrito:       'PedidosAprobadosCarrito',
        GestionPedidosAprobados:       'PedidosAprobadosCarrito',
        PedidosCarrito:                'PedidosAprobadosCarrito',
        ProductosPublic:               'ProductosPublico',
        ProductosPublicos:             'ProductosPublico',
        CatalogoProductos:             'ProductosPublico',
        InventarioAdmin:               'Inventario',
        GestionInventario:             'Inventario',
        KardexInventario:              'Inventario',
        InventarioKardex:              'Inventario',
        // Gobernanza: shell interno; la ruta debe usar ParametrosGobernanza o default de GobernanzaModuloDinamico
        GobernanzaModuloPorRuta:       'ParametrosGobernanza',
        TenantGlobal:                'TenantGlobal',
        TenantGlobalOperaciones:     'TenantGlobal',
        MarcoPermisosAfiliado:         'MarcoPermisosAfiliadoParametrizacion',
        TechoPermisosAfiliado:         'MarcoPermisosAfiliadoParametrizacion',
        ParametrizacionMarcoAfiliado:  'MarcoPermisosAfiliadoParametrizacion',
        // Rutas de usuarios/gobernanza en BD sin .tsx homónimo
        UsuariosGobernanza:            'GestionUsuarios',
        UsuariosGobernanzaPerfilCliente: 'Perfil',
        UsuariosGobernanzaAdministracionTenant: 'GestionUsuarios',
        // Nómina Colombia
        Nomina:                        'NominaColombia',
        CalculoNomina:                 'NominaColombia',
        NominaColombiaAdmin:           'NominaColombia',
        LiquidacionNomina:             'NominaColombia',
        // Referidos: dashboard-de-referidos en BD puede apuntar a GestionReferidos.tsx
        DashboardReferidos:            'GestionReferidos',
        ReferidosPanel:                'GestionReferidos',
        ArbolReferidos:                'GestionReferidos',
        // Terceros: la BD puede referenciar el nombre corto del módulo
        Terceros:                      'TercerosCrudModalPage',
        GestionTerceros:               'TercerosCrudModalPage',
    };

    for (const [alias, target] of Object.entries(aliases)) {
        if (map[target] && !map[alias]) {
            map[alias] = map[target];
        }
    }

    // Compatibilidad dirigida: algunas rutas viejas en BD siguen apuntando
    // a RouteUserMenuSettings aunque la pantalla real ahora es ParametrizacionMenu.
    if (map.ParametrizacionMenu) {
        map.RouteUserMenuSettings = map.ParametrizacionMenu;
    }

    // Rutas en BD que apuntan al archivo del modal: sin props el Dialog queda cerrado (pantalla vacía).
    const modalRouteOverrides: Record<string, string> = {
        UsuarioSuperAdminModal: 'UsuarioSuperAdminModalPage',
        UsuarioGlobalModal: 'UsuarioGlobalModalPage',
        TercerosCrudModal: 'TercerosCrudModalPage',
    };
    for (const [routeName, pageName] of Object.entries(modalRouteOverrides)) {
        if (map[pageName]) {
            map[routeName] = map[pageName];
        }
    }

    // Los componentes *Tab de Inventario requieren props del contenedor Inventario.
    // Las rutas dinamicas no suministran props, por lo que deben montar paginas wrapper.
    const inventoryRouteOverrides: Record<string, string> = {
        InventarioAjustesTab: 'InventarioAjustesPage',
        InventarioBodegasTab: 'InventarioBodegasPage',
        InventarioTrmConfiguracionTab: 'InventarioTrmPage',
        InventarioMovimientosTab: 'InventarioMovimientosPage',
        InventarioOrdenComprasTab: 'InventarioOrdenComprasPage',
        InventarioConciliacionTab: 'InventarioConciliacionPage',
    };
    for (const [routeName, pageName] of Object.entries(inventoryRouteOverrides)) {
        if (map[pageName]) {
            map[routeName] = map[pageName];
        }
    }

    return map;
};

const componentMap = buildComponentMap();

class DynamicPageErrorBoundary extends Component<
    { children: ReactNode; routePath: string; componentName: string },
    { error: Error | null }
> {
    state: { error: Error | null } = { error: null };

    static getDerivedStateFromError(error: Error): { error: Error } {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        reportarErrorFrontend(error, {
            errorBoundary: 'DynamicPageErrorBoundary',
            reactErrorType: 'dynamic-route-render',
            routePath: this.props.routePath,
            componentName: this.props.componentName || 'sin-componente',
            browserPathname: window.location.pathname,
            browserUrl: window.location.href,
            reactComponentStack: info.componentStack || 'no-disponible',
        });
        console.error('[MABS][ROUTER][ERROR-RENDER] Pagina dinamica fallo', {
            routePath: this.props.routePath,
            componentName: this.props.componentName,
            message: error.message,
            stack: error.stack,
            componentStack: info.componentStack,
        });
    }

    render(): ReactNode {
        if (!this.state.error) return this.props.children;
        return (
            <div className="m-6 rounded-lg border border-destructive bg-destructive/10 p-6 text-destructive">
                <h2 className="text-lg font-semibold">Error renderizando la pagina</h2>
                <p className="mt-2 text-sm">{this.state.error.message}</p>
                <p className="mt-2 text-xs">Componente: {this.props.componentName || 'sin componente'}</p>
            </div>
        );
    }
}

// —— Types ———————————————————————————————————————————————————————————————————————

interface RouteConfig {
    path: string;
    component: string;
    children?: RouteConfig[];
}

interface AuthorizedRoutes {
    publicRoutes?: RouteConfig[];
    adminRoutes?: RouteConfig[];
    authRoutes?: RouteConfig[];
    hybridStorefrontRoutes?: RouteConfig[];
    hybridAdminShellRoutes?: RouteConfig[];
    warnings?: Array<{ code: string; message: string }>;
    loadFailed?: boolean;
}

// ── Hybrid layout ──────────────────────────────────────────────────────────────
// Rutas híbridas de panel (/admin/* sin flag de tienda): AdminLayout con sesión.
const flattenRouteConfigs = (routes: RouteConfig[] = []): Array<{ path: string; component: string }> => {
    const flat: Array<{ path: string; component: string }> = [];
    const walk = (items: RouteConfig[] = [], parentPath = ''): void => {
        items.forEach((route) => {
            const rawPath = String(route.path || '').trim();
            // Igual que renderRoutes: el catálogo suele entregar los hijos con la ruta completa (ya incluye al
            // padre). Concatenar de nuevo duplicaba el prefijo (/admin/parametros/parametros/...) y la ruta real
            // nunca figuraba como autorizada.
            const relativo = (valor: string): string => valor.replace(/^\/admin\/?/i, '').replace(/^\/+|\/+$/g, '');
            const padreRel = relativo(parentPath);
            const hijoRel = relativo(rawPath);
            const yaIncluyePadre = Boolean(padreRel) && (hijoRel === padreRel || hijoRel.startsWith(`${padreRel}/`));
            const fullPath = parentPath && !yaIncluyePadre
                ? `${parentPath.replace(/\/$/, '')}/${rawPath.replace(/^\//, '')}`
                : rawPath;
            if (fullPath) {
                flat.push({
                    path: fullPath.startsWith('/admin/')
                        ? fullPath
                        : `/admin/${fullPath.replace(/^\/admin\/?/i, '').replace(/^\//, '')}`,
                    component: String(route.component || ''),
                });
            }
            if (Array.isArray(route.children) && route.children.length > 0) {
                walk(route.children, fullPath);
            }
        });
    };
    walk(routes);
    return flat;
};

function HybridLayout(): ReactElement {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    useEffect(() => {
        persistHybridSpaPath(location.pathname);
    }, [location.pathname, isAuthenticated]);

    if (loading) return <LoadingScreen />;
    return isAuthenticated ? <AdminLayout /> : <PublicLayout />;
}

// ── Root redirect ──────────────────────────────────────────────────────────────

function RootRedirect({ user }: { user: any }): ReactElement {
    const [targetPath, setTargetPath] = useState<string | null>(user ? null : getGovernedPublicHomePath());

    useEffect(() => {
        if (!user) {
            setTargetPath(getGovernedPublicHomePath());
            return;
        }

        let active = true;
        const resolveTarget = async (): Promise<void> => {
            try {
                const nextPath = await getPrivateHomeRoute();
                if (!active) return;
                setTargetPath(nextPath?.trim() || readCachedPrivateHomeRoute() || getGovernedPublicHomePath());
            } catch {
                if (!active) return;
                setTargetPath(readCachedPrivateHomeRoute() || getGovernedPublicHomePath());
            }
        };

        void resolveTarget();
        return () => { active = false; };
    }, [user]);

    if (!targetPath) {
        return <div>Cargando redireccion...</div>;
    }

    return <Navigate to={targetPath} replace />;
}

// —— Comparación de rutas ————————————————————————————————————————————————————————————

/** Normaliza una ruta para comparar: sin barras finales, decodificada y en minúsculas (React Router no distingue mayúsculas). */
const normalizarRutaComparable = (ruta: string): string => {
    let valor = String(ruta || '').trim();
    try { valor = decodeURIComponent(valor); } catch { /* se compara tal cual */ }
    return (valor.replace(/\/+$/, '') || '/').toLowerCase();
};

/** true si `actual` coincide con alguna ruta autorizada; los segmentos `:param` aceptan cualquier valor. */
const rutaCoincideConAutorizadas = (actual: string, autorizadas: Iterable<string>): boolean => {
    const segmentosActual = normalizarRutaComparable(actual).split('/');
    for (const candidata of autorizadas) {
        const segmentos = normalizarRutaComparable(candidata).split('/');
        if (segmentos.length !== segmentosActual.length) continue;
        if (segmentos.every((seg, i) => seg.startsWith(':') || seg === segmentosActual[i])) return true;
    }
    return false;
};

/** <Navigate> que deja registrado por qué redirige. */
function RedireccionRegistrada({ to, origen, detalle }: { to: string; origen: string; detalle?: Record<string, unknown> }): ReactElement {
    // `detalle` llega como objeto nuevo en cada render: se lee por ref para registrar una sola vez por destino/origen.
    const detalleRef = useRef(detalle);
    detalleRef.current = detalle;
    useEffect(() => {
        registrarRedireccion(origen, detalleRef.current, to);
    }, [to, origen]);
    return <Navigate to={to} replace />;
}

// —— Admin redirect ———————————————————————————————————————————————————————————————

function AdminEntryRedirect({ source = 'entrada' }: { source?: string }): ReactElement {
    useEffect(() => {
        // La entrada normal a /admin no es un error; solo se avisa cuando la pantalla no existe o no esta autorizada.
        if (source === 'entrada') return;
        toast.warning('La pantalla solicitada no está disponible para tu usuario. Te redirigimos al inicio.', {
            toastId: 'redireccion-' + source,
        });
    }, [source]);
    return <RedireccionRegistrada to="/public/render/home" origen={'AdminEntryRedirect:' + source} />;
}

// —— Layout routes ————————————————————————————————————————————————————————————————

interface RouteLoadError {
    status?: number;
    message: string;
}

const MAX_REINTENTOS_CARGA_FALLIDA = 6;
const REINTENTO_CARGA_FALLIDA_MS = 5_000;

export default function LayoutRoutes(): ReactElement {
    const [authorizedRoutes, setAuthorizedRoutes] = useState<AuthorizedRoutes | null>(null);
    const [menuTagRoutes, setMenuTagRoutes] = useState<RouteConfig[]>([]);
    const [routeLoadError, setRouteLoadError] = useState<RouteLoadError | null>(null);
    const { user, isAuthenticated } = useAuth();
    const { showLoading, hideLoading } = useLoading();
    const location = useLocation();
    const navigate = useNavigate();
    const rutaAusenteConsecutivaRef = useRef<{ path: string; intentos: number; primeraDeteccion: number }>({ path: '', intentos: 0, primeraDeteccion: 0 });
    const fallosSilenciososRef = useRef(0);
    const rutasCargadasParaRef = useRef<string | null>(null);
    // Rutas del menú de usuario de la última carga buena (pantallas autorizadas solo por etiqueta de menú).
    const menuTagRoutesPrevRef = useRef<RouteConfig[]>([]);
    // Identidad estable del usuario: un nuevo objeto `user` (refresco de perfil/token) no debe reiniciar las rutas.
    const usuarioKey = String((user as any)?._id ?? (user as any)?.iud ?? (user as any)?.id ?? (user as any)?.correo ?? (user ? 'sesion' : ''));
    const shownRouteWarningCodesRef = useRef<Set<string>>(new Set());

    useEffect(() => { reportarRedireccionPrevia(); }, []);

    // Aviso pendiente de una redireccion que recargo la pagina (p. ej. sesion expirada o revocada).
    useEffect(() => {
        const aviso = consumirAvisoRedireccion();
        if (aviso) toast.warning(aviso, { toastId: 'aviso-redireccion-sesion' });
    }, []);

    useEffect(() => {
        showLoading();
        const timer = setTimeout(() => hideLoading(), 500);
        return () => clearTimeout(timer);
    }, [location.pathname, showLoading, hideLoading]);

    useEffect(() => {
        // Mismo usuario con rutas ya cargadas: el refresco es silencioso. Reiniciar el árbol de rutas
        // (LoadingScreen) desmontaría la pantalla del usuario y perdería su trabajo en curso.
        const yaCargado = rutasCargadasParaRef.current !== null && rutasCargadasParaRef.current === usuarioKey;
        if (!yaCargado) {
            setRouteLoadError(null);
            setAuthorizedRoutes(null);
        }

        const loadRoutes = async (silent = false, permitirRedireccion = true): Promise<void> => {
            try {
                const [routes, tagsRes] = await Promise.all([
                    getAuthorizedRoutes(),
                    usuarioKey ? resolveCurrentRouteMenuTags({ menuTipo: 'USER_DROPDOWN' })
                        .catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
                ]);

                (routes.warnings ?? []).forEach(({ code, message }) => {
                    if (shownRouteWarningCodesRef.current.has(code)) return;
                    shownRouteWarningCodesRef.current.add(code);
                    toast.warning(message, { toastId: 'route-warning-' + code });
                });

                // Extraer rutas únicas de los menu tags que tengan componente definido
                const tagRoutes: RouteConfig[] = (tagsRes?.data ?? [])
                    .filter(tag => tag.routePath || tag.ruta?.path)
                    .map(tag => {
                        const path = `/admin/${(tag.routePath || tag.ruta?.path || '')
                            .replace(/^\/admin\//, '')
                            .replace(/^\//, '')}`;
                        return {
                            path,
                            component: normalizeAdminRouteComponent(tag.ruta?.component || '', path),
                        };
                    })
                    .filter((route) => Boolean(route.component));

                // Pantallas como Dashboard Admin se autorizan solo por la etiqueta del menú de usuario. Si en una
                // recarga silenciosa esa lista llega vacía habiendo tenido rutas, es una respuesta incompleta:
                // se conserva la lista anterior en vez de tratar esas pantallas como revocadas.
                if (silent && tagRoutes.length === 0 && menuTagRoutesPrevRef.current.length > 0) {
                    tagRoutes.push(...menuTagRoutesPrevRef.current);
                }

                if (silent && (routes as AuthorizedRoutes).loadFailed) {
                    // Una carga fallida (API caída o catálogo vacío transitorio) no significa "sin acceso":
                    // se conserva la pantalla y las rutas actuales, y se reintenta más tarde.
                    if (fallosSilenciososRef.current < MAX_REINTENTOS_CARGA_FALLIDA) {
                        fallosSilenciososRef.current += 1;
                        window.setTimeout(() => { void loadRoutes(true); }, REINTENTO_CARGA_FALLIDA_MS);
                    }
                    return;
                }
                fallosSilenciososRef.current = 0;

                if (silent) {
                    const authorizedAdminPaths = new Set(
                        flattenRouteConfigs((routes as AuthorizedRoutes).adminRoutes ?? [])
                            .map((route) => {
                                const relativePath = String(route.path || '').replace(/^\/admin\/?/i, '').replace(/^\/+|\/+$/g, '');
                                return relativePath ? `/admin/${relativePath}` : '/admin';
                            }),
                    );
                    tagRoutes.forEach((route) => authorizedAdminPaths.add(route.path.replace(/\/+$/, '') || '/'));
                    // Las rutas híbridas de panel también se sirven bajo /admin y son rutas autorizadas.
                    flattenRouteConfigs((routes as AuthorizedRoutes).hybridAdminShellRoutes ?? [])
                        .forEach((route) => authorizedAdminPaths.add(route.path));
                    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
                    const currentAdminAuthorized = normalizarRutaComparable(currentPath) === '/admin'
                        || rutaCoincideConAutorizadas(currentPath, authorizedAdminPaths);

                    // Una lista sin ninguna ruta admin no prueba que el usuario perdió el acceso: es una carga
                    // incompleta. Se conserva la pantalla y se reintenta, igual que ante un fallo de carga.
                    if (authorizedAdminPaths.size === 0 && normalizarRutaComparable(currentPath).startsWith('/admin/')) {
                        if (fallosSilenciososRef.current < MAX_REINTENTOS_CARGA_FALLIDA) {
                            fallosSilenciososRef.current += 1;
                            window.setTimeout(() => { void loadRoutes(true); }, REINTENTO_CARGA_FALLIDA_MS);
                        }
                        return;
                    }

                    if (normalizarRutaComparable(currentPath).startsWith('/admin/') && !currentAdminAuthorized) {
                        // Un aviso que solo toca reglas (p. ej. guardar una regla TG) no debe sacar al usuario de su pantalla.
                        if (!permitirRedireccion) return;
                        // Una operación de sincronización en curso (o recién terminada) puede dejar la ruta
                        // fuera de la lista un instante: no se expulsa al usuario ni se pierde su formulario.
                        if (redireccionRutasSuprimida()) {
                            rutaAusenteConsecutivaRef.current = { path: '', intentos: 0, primeraDeteccion: 0 };
                            // La pantalla se conserva mientras el servidor recalcula; al terminar la gracia se
                            // verifica de nuevo, y solo si la ruta sigue sin identificarse se redirige.
                            window.setTimeout(() => { void loadRoutes(true); }, REVERIFICACION_TRAS_GRACIA_MS);
                            return;
                        }
                        const anterior = rutaAusenteConsecutivaRef.current;
                        const intentos = anterior.path === currentPath ? anterior.intentos + 1 : 1;
                        const primeraDeteccion = anterior.path === currentPath ? anterior.primeraDeteccion : Date.now();
                        const transcurridoMs = Date.now() - primeraDeteccion;
                        const rechazoConfirmado = intentos >= 3 && transcurridoMs >= 3_000;
                        rutaAusenteConsecutivaRef.current = { path: currentPath, intentos, primeraDeteccion };
                        if (!rechazoConfirmado) {
                            window.setTimeout(() => { void loadRoutes(true); }, 1_500);
                            return;
                        }
                        rutaAusenteConsecutivaRef.current = { path: '', intentos: 0, primeraDeteccion: 0 };
                        toast.warning('Ya no tienes acceso a esta pantalla o su configuración cambió. Te redirigimos al inicio.', {
                            toastId: 'redireccion-ruta-no-autorizada',
                        });
                        registrarRedireccion('ruta-no-autorizada-confirmada', {
                            rutaActual: currentPath,
                            intentos,
                            rutasAdminAutorizadas: Array.from(authorizedAdminPaths).slice(0, 80),
                            totalAutorizadas: authorizedAdminPaths.size,
                        }, '/public/render/home');
                        navigate('/public/render/home', { replace: true });
                        return;
                    }
                }
                rutaAusenteConsecutivaRef.current = { path: '', intentos: 0, primeraDeteccion: 0 };
                rutasCargadasParaRef.current = usuarioKey;
                setAuthorizedRoutes(routes as AuthorizedRoutes);
                menuTagRoutesPrevRef.current = tagRoutes;
                setMenuTagRoutes(tagRoutes);
            } catch (error: any) {
                console.error('Error cargando rutas:', error);
                if (silent) return;
                const status = error?.status ?? error?.response?.status ?? null;
                setRouteLoadError({
                    status,
                    message: error?.message || 'Error al cargar las rutas de la aplicacion',
                });
                setAuthorizedRoutes({ publicRoutes: [], adminRoutes: [], authRoutes: [], hybridStorefrontRoutes: [], hybridAdminShellRoutes: [] });
            }
        };

        let refreshTimer: ReturnType<typeof setTimeout> | null = null;
        const handleRoutesUpdated = (evento?: Event): void => {
            const scopes = (evento as CustomEvent<{ scopes?: string[] }> | undefined)?.detail?.scopes;
            const soloReglas = Array.isArray(scopes) && scopes.length > 0 && scopes.every((sc) => sc === 'reglas' || sc === 'menuTags');
            // Cualquier cambio de rutas/gobernanza (desde cualquier módulo) deja al usuario en su pantalla
            // mientras se recalculan las rutas autorizadas, en lugar de expulsarlo al inicio.
            iniciarGraciaRedireccion();
            clearSessionCaches();
            if (refreshTimer) clearTimeout(refreshTimer);
            refreshTimer = setTimeout(() => {
                refreshTimer = null;
                void loadRoutes(true, !soloReglas);
            }, 100);
        };

        void loadRoutes(yaCargado);
        window.addEventListener('admin-routes-updated', handleRoutesUpdated);
        window.addEventListener(GOBERNANZA_BROWSER_EVENT, handleRoutesUpdated);

        return () => {
            if (refreshTimer) clearTimeout(refreshTimer);
            window.removeEventListener('admin-routes-updated', handleRoutesUpdated);
            window.removeEventListener(GOBERNANZA_BROWSER_EVENT, handleRoutesUpdated);
        };
    }, [navigate, usuarioKey]);

    useEffect(() => {
        if (!routeLoadError || location.pathname.includes('estado-sistema')) return;
        toast.error('No se pudieron cargar tus pantallas autorizadas. Te redirigimos al inicio.', {
            toastId: 'redireccion-error-rutas',
        });
    }, [routeLoadError, location.pathname]);

    if (routeLoadError) {
        // Estado-sistema siempre debe ser accesible aunque el backend esté caído
        if (location.pathname.includes('estado-sistema')) {
            return (
                <Suspense fallback={<LoadingScreen />}>
                    <Routes>
                        <Route element={<PublicLayout />}>
                            <Route path="public/render/estado-sistema" element={<EstadoSistema />} />
                        </Route>
                        <Route path="*" element={<Navigate to="/public/render/estado-sistema" replace />} />
                    </Routes>
                </Suspense>
            );
        }
        return <RedireccionRegistrada to="/public/render/home" origen="error-carga-rutas" detalle={{ status: routeLoadError.status, mensaje: routeLoadError.message }} />;
    }

    if (!authorizedRoutes) {
        return <LoadingScreen />;
    }

    const hybridStorefrontRoutes = authorizedRoutes.hybridStorefrontRoutes ?? [];
    const detalleProductoRuta = registeredComponentRoute([
        ...(authorizedRoutes.publicRoutes ?? []),
        ...(authorizedRoutes.authRoutes ?? []),
        ...hybridStorefrontRoutes,
    ], 'DetalleProducto');
    const hybridAdminShellRoutes = authorizedRoutes.hybridAdminShellRoutes ?? [];
    const adminRoutesFlat = flattenRouteConfigs(authorizedRoutes.adminRoutes ?? []);
    const menuTagRoutesFlat = flattenRouteConfigs(menuTagRoutes);
    const currentAdminPath = location.pathname.replace(/\/+$/, '') || '/';
    const currentAdminRouteRegistrada = [...adminRoutesFlat, ...menuTagRoutesFlat].some((route) => {
        const routePath = route.path.replace(/\/+$/, '') || '/';
        return routePath === currentAdminPath;
    });

    const renderFallbackElement = (route: RouteConfig): ReactElement => (
        <DynamicRouteFallback routePath={route.path} componentName={route.component} />
    );

    const renderRoutes = (routes: RouteConfig[], parentPath = ''): ReactElement[] => {
        return routes.map(route => {
            const normalizedParentPath = String(parentPath || '').replace(/^\/+|\/+$/g, '');
            const normalizedRoutePath = String(route.path || '').replace(/^\/+|\/+$/g, '');
            const routeAlreadyIncludesParent = Boolean(
                normalizedParentPath
                && (
                    normalizedRoutePath === normalizedParentPath
                    || normalizedRoutePath.startsWith(`${normalizedParentPath}/`)
                )
            );
            const routeFullPath = normalizedParentPath && !routeAlreadyIncludesParent
                ? `${normalizedParentPath}/${normalizedRoutePath}`
                : normalizedRoutePath;
            const resolvedComponent = normalizeAdminRouteComponent(route.component, routeFullPath);
            const LazyComponent = componentMap[resolvedComponent] || componentMap[route.component];
            const hasChildren = Array.isArray(route.children) && route.children.length > 0;
            // Ruta relativa al padre: quitar el prefijo del padre si viene con path completo
            const relativePath = normalizedParentPath && routeAlreadyIncludesParent
                ? routeFullPath.slice(normalizedParentPath.length).replace(/^\/+/, '')
                : normalizedRoutePath;

            const leafElement = LazyComponent
                ? (
                    <DynamicPageErrorBoundary routePath={routeFullPath} componentName={resolvedComponent || route.component}>
                        <MarcadorConsumoVista componente={resolvedComponent || route.component} ruta={routeFullPath} enabled={!hasChildren}>
                            <Suspense fallback={<div>Cargando...</div>}><LazyComponent /></Suspense>
                        </MarcadorConsumoVista>
                    </DynamicPageErrorBoundary>
                )
                : renderFallbackElement(route);

            if (!hasChildren) {
                return (
                    <Route key={route.path} path={relativePath} element={leafElement} />
                );
            }

            // Ruta padre: usa <Outlet /> como contenedor para que los hijos
            // no se apilen sobre el componente padre. El componente del padre
            // se monta como index route, respetando la sincronización con componentMap.
            return (
                <Route key={route.path} path={relativePath} element={<Outlet />}>
                    <Route index element={leafElement} />
                    {renderRoutes(route.children!, routeFullPath)}
                </Route>
            );
        }).filter(Boolean) as ReactElement[];
    };

    return (
        <Suspense fallback={<LoadingScreen />}>
            <Routes>
                <Route path="/" element={<RootRedirect user={user} />} />

                <Route element={<PublicLayout />}>
                    <Route path="public/render" element={<Navigate to={getGovernedPublicHomePath()} replace />} />
                    <Route path="public/render/home" element={<Home />} />
                    <Route path="productos" element={<Productos />} />
                    <Route path="public/render/productos" element={<Productos />} />
                    <Route path="producto/:id" element={<MarcadorConsumoVista componente="DetalleProducto" ruta={detalleProductoRuta}><DetalleProducto /></MarcadorConsumoVista>} />
                    <Route path="public/render/producto/:id" element={<MarcadorConsumoVista componente="DetalleProducto" ruta={detalleProductoRuta}><DetalleProducto /></MarcadorConsumoVista>} />
                    <Route path="carrito" element={<Carrito />} />
                    <Route path="public/render/carrito" element={<Carrito />} />
                    <Route path="public/render/carrito-compras" element={<Carrito />} />
                    <Route path="public/render/carrrto-compras" element={<Carrito />} />
                    <Route path="checkout" element={<Checkout />} />
                    <Route path="public/render/checkout" element={<Checkout />} />
                    <Route path="public/render/finalizar-compra" element={<Checkout />} />
                    {authorizedRoutes.publicRoutes && renderRoutes(authorizedRoutes.publicRoutes)}
                    {renderRoutes(hybridStorefrontRoutes)}
                    <Route path="membresia/cuenta-verificada" element={<CuentaVerificadaMembresia />} />
                    <Route path="membresia/*" element={<MembershipRoutes />} />
                    <Route path="cambiar-contrasena-provisional" element={<CambiarContrasenaProvisional />} />
                    <Route path="activar-cuenta" element={<ActivacionCuenta />} />
                    <Route path="recuperar-contrasena" element={<RecuperarContrasenaEntry />} />
                    <Route path="public/render/recuperar-contrasena" element={<RecuperarContrasenaEntry />} />
                    <Route path="recuperar/:token" element={<RecuperarContrasenaToken />} />
                    {user && <Route path="perfil" element={<Perfil />} />}
                </Route>

                <Route element={<AuthLayout />}>
                    {authorizedRoutes.authRoutes && renderRoutes(authorizedRoutes.authRoutes)}
                </Route>

                {hybridAdminShellRoutes.length > 0 && (
                    <Route element={<HybridLayout />}>
                        {renderRoutes(hybridAdminShellRoutes)}
                    </Route>
                )}

                {isAuthenticated && ((authorizedRoutes?.adminRoutes?.length ?? 0) > 0 || menuTagRoutes.length > 0) && (
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminEntryRedirect />} />
                        {/*
                          Ruta estable del visor de auditorías. También puede existir en el
                          catálogo dinámico, pero no debe caer en el wildcard mientras ese
                          catálogo se refresca o el árbol de sidebar omite nodos no visibles.
                        */}
                        <Route path="dinamic/rutas/auditoria-vistas" element={<AuditoriaCrudPage />} />
                        {renderRoutes(authorizedRoutes?.adminRoutes ?? [])}
                        {renderRoutes(menuTagRoutes.map((route) => ({
                            ...route,
                            path: route.path.replace(/^\/admin\/?/, ''),
                        })))}
                        <Route path="*" element={<AdminEntryRedirect source="ruta-admin-no-registrada" />} />
                    </Route>
                )}

                <Route path="*" element={<RedireccionRegistrada to="/public/render/home" origen="ruta-no-registrada-global" detalle={{ autenticado: isAuthenticated, rutasAdmin: authorizedRoutes?.adminRoutes?.length ?? 0, rutasMenuTag: menuTagRoutes.length }} />} />
            </Routes>
        </Suspense>
    );
}

// PR hecho por Gustavo Pereira el 13-02-2026
