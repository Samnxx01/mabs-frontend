import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { getAuthorizedRoutes, normalizeAdminRouteComponent, clearSessionCaches } from '@/app/services/routeService';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { registrarRedireccion, reportarRedireccionPrevia } from '@/app/router/redireccionDiagnostico';
import { iniciarGraciaRedireccion, redireccionRutasSuprimida, REVERIFICACION_TRAS_GRACIA_MS } from '@/app/router/redireccionRutasGuard';
import { resolveCurrentRouteMenuTags } from '@/app/services/routesService';
import { useLoading } from '@/app/providers/LoadingProvider';
import { toast } from 'react-toastify';
import { consumirAvisoRedireccion } from '@/app/services/avisoRedireccion';
import { RouteConfig, AuthorizedRoutes, flattenRouteConfigs, normalizarRutaComparable, rutaCoincideConAutorizadas, RouteLoadError, MAX_REINTENTOS_CARGA_FALLIDA, REINTENTO_CARGA_FALLIDA_MS } from './layoutRoutesTipos';

/**
 * Estado, efectos y acciones de LayoutRoutes. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useLayoutRoutes() {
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
  const usuarioIdentidad = user as { _id?: string; iud?: string; id?: string; correo?: string } | null | undefined;
  const usuarioKey = String(usuarioIdentidad?._id ?? usuarioIdentidad?.iud ?? usuarioIdentidad?.id ?? usuarioIdentidad?.correo ?? (user ? 'sesion' : ''));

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
      } catch (err: unknown) {
        console.error('Error cargando rutas:', err);
        if (silent) return;
        const error = err as { status?: number; response?: { status?: number }; message?: string } | null;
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

  return {
    location,
    authorizedRoutes,
    menuTagRoutes,
    routeLoadError,
    user,
    isAuthenticated,
  };
}
