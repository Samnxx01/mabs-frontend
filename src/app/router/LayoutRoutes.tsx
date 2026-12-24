import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { pageModules as _pageModules } from './pageModules';
import { Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom';
import { Component, useState, useEffect, useRef, ReactElement, lazy, Suspense, type ErrorInfo, type ReactNode } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import MarcadorConsumoVista from './MarcadorConsumoVista';
import { registeredComponentRoute, rutaVistaConsumidora } from './registeredComponentRoute';
import { getPrivateHomeRoute, normalizeAdminRouteComponent, readCachedPrivateHomeRoute } from '@/app/services/routeService';
import { registrarRedireccion } from '@/app/router/redireccionDiagnostico';
import { flattenRouteConfigs, separarRutasFueraDelPadre } from '@/app/router/hooks/layoutRoutesTipos';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { persistHybridSpaPath } from '@/app/services/api';
import { toast } from 'react-toastify';
import PublicLayout from '@/app/presentation/layouts/PublicLayout';
import AuthLayout from '@/app/presentation/layouts/AuthLayout';
import LoadingScreen from '@/app/presentation/components/common/LoadingScreen';
import Precarga from '@/app/presentation/components/common/Precarga';
import { reportarErrorFrontend } from '@/app/observability/newRelicBrowser';
import { useLayoutRoutes } from './hooks/useLayoutRoutes';
import { ComponentMapType, RouteConfig } from './hooks/layoutRoutesTipos';

const AdminLayout = lazy(() => import('@/app/presentation/layouts/AdminLayout'));

const MembershipRoutes = lazy(() => import('./MembershipRoutes').then((m) => ({ default: m.MembershipRoutes })));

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


const buildComponentMap = (): ComponentMapType => {
    const map: ComponentMapType = {};

    // 1. Registro automático por nombre de archivo con lazy loading
    for (const [filePath, mod] of Object.entries(_pageModules)) {
        const match = filePath.match(/\/([^/]+)\.tsx$/);
        if (match?.[1]) {
            const baseName = match[1];
            map[baseName] = lazy(() =>
                mod().then((m: Record<string, React.ComponentType<object> | undefined>) => {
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
                {/* El error queda retenido hasta volver a montar la página: sin esto no habría forma visible de salir. */}
                <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-md border border-destructive px-3 py-1.5 text-sm font-medium">
                    Recargar página
                </button>
            </div>
        );
    }
}

// —— Types ———————————————————————————————————————————————————————————————————————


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


function RootRedirect({ user }: { user: unknown }): ReactElement {
    const [targetPath, setTargetPath] = useState<string | null>(user ? null : getGovernedPublicHomePath());

    // Al cerrar sesión se vuelve al inicio público en el mismo render.
    useAjustarAlCambiar([user], () => { if (!user) setTargetPath(getGovernedPublicHomePath()); });

    useEffect(() => {
        if (!user) return;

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
        return <Precarga mensaje="Preparando tu inicio" />;
    }

    return <Navigate to={targetPath} replace />;
}

// —— Comparación de rutas ————————————————————————————————————————————————————————————


/** <Navigate> que deja registrado por qué redirige. */
function RedireccionRegistrada({ to, origen, detalle }: { to: string; origen: string; detalle?: Record<string, unknown> }): ReactElement {
    // `detalle` llega como objeto nuevo en cada render: se lee por ref para registrar una sola vez por destino/origen.
    const detalleRef = useRef(detalle);
    useEffect(() => { detalleRef.current = detalle; }); // refleja la última versión sin escribir el ref durante el render
    useEffect(() => {
        registrarRedireccion(origen, detalleRef.current, to);
    }, [to, origen]);
    return <Navigate to={to} replace />;
}

// —— Admin redirect ———————————————————————————————————————————————————————————————


function AdminEntryRedirect({ source = 'entrada', rutasAutorizadas = [] }: { source?: string; rutasAutorizadas?: string[] }): ReactElement {
    const { pathname } = useLocation();
    // La lista llega como arreglo nuevo en cada render: se lee por ref para avisar una sola vez por ruta.
    const autorizadasRef = useRef(rutasAutorizadas);
    useEffect(() => { autorizadasRef.current = rutasAutorizadas; });
    useEffect(() => {
        const autorizadas = autorizadasRef.current;
        // La entrada normal a /admin no es un error; solo se avisa cuando la pantalla no existe o no esta autorizada.
        if (source === 'entrada') return;
        // `consolaPrivada` solo deja pasar esta etiqueta y códigos de motivo conocidos; la ruta y las rutas autorizadas
        // quedan en memoria: mabsDiagnostico.ultimaRedireccion().
        console.warn('[ACCESO-DENEGADO]', { motivo: 'VISTA_NO_REGISTRADA' });
        // La ruta pedida se muestra en el aviso (la consola oculta los datos): es la dirección que el propio usuario abrió.
        const ultimoTramo = pathname.split('/').filter(Boolean).pop() ?? '';
        const parecidas = ultimoTramo
            ? autorizadas.filter((ruta) => ruta.toLowerCase().includes(ultimoTramo.toLowerCase())).slice(0, 3)
            : [];
        toast.warning(`La pantalla solicitada no está disponible para tu usuario. Te redirigimos al inicio. Ruta: ${pathname} · autorizadas: ${autorizadas.length} · registradas parecidas: ${parecidas.length ? parecidas.join(' | ') : 'ninguna'}`, {
            toastId: 'redireccion-' + source,
        });
    }, [source, pathname]);
    return (
        <RedireccionRegistrada
            to="/public/render/home"
            origen={'AdminEntryRedirect:' + source}
            detalle={{
                rutaSolicitada: pathname,
                motivo: 'La ruta no está en las rutas autorizadas que devolvió el backend (no depende de la política en el frontend).',
                totalRutasAutorizadas: rutasAutorizadas.length,
                rutasAutorizadas: rutasAutorizadas.slice(0, 120),
            }}
        />
    );
}

// —— Layout routes ————————————————————————————————————————————————————————————————


const componentMap = buildComponentMap();


export default function LayoutRoutes(): ReactElement {
  const {
    location,
    authorizedRoutes,
    menuTagRoutes,
    routeLoadError,
    user,
    isAuthenticated,
    authLoading,
  } = useLayoutRoutes();

  // No muestra rutas de otra identidad mientras se restaura la sesion.
  if (authLoading) return <LoadingScreen />;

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
  // Solo para el registro de diagnóstico de redirecciones (consola).
  const rutasAdminAutorizadasLog = flattenRouteConfigs(authorizedRoutes.adminRoutes ?? []).map((r) => r.path);

  const renderFallbackElement = (route: RouteConfig): ReactElement => (
    <DynamicRouteFallback routePath={route.path} componentName={route.component} />
  );

  /**
   * Registra las rutas dinámicas. El menú agrupa por suite → módulo → formulario → subformulario, pero la URL
   * de cada vista es su path propio: las que cuelgan de un padre con otro prefijo se registran al nivel raíz
   * con su path completo (React Router solo anida rutas cuyo path empieza por el del padre). Aplica a todos
   * los grupos (panel, públicas, auth, híbridas), no solo a una vista.
   */
  const renderRoutes = (routes: RouteConfig[], parentPath = '', prefijoVista = ''): ReactElement[] => {
    if (parentPath) return renderNivelRutas(routes, parentPath, prefijoVista);
    const { arbol, separadas } = separarRutasFueraDelPadre(routes);
    return [...renderNivelRutas(arbol, '', prefijoVista), ...renderNivelRutas(separadas, '', prefijoVista)];
  };

  const renderNivelRutas = (routes: RouteConfig[], parentPath = '', prefijoVista = ''): ReactElement[] => {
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
            <MarcadorConsumoVista componente={resolvedComponent || route.component} ruta={rutaVistaConsumidora(route.pathGuardado, routeFullPath, prefijoVista)} enabled={!hasChildren}>
              <Suspense fallback={<Precarga mensaje="Preparando tu pantalla" />}><LazyComponent /></Suspense>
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
          {renderRoutes(route.children!, routeFullPath, prefijoVista)}
        </Route>
      );
    }).filter(Boolean) as ReactElement[];
  };

  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/" element={<RootRedirect user={user} />} />

        <Route element={<PublicLayout />}>
          <Route path="public/render/estado-sistema" element={<EstadoSistema />} />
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
            {renderRoutes(authorizedRoutes?.adminRoutes ?? [], '', 'admin')}
            {renderRoutes(menuTagRoutes.map((route) => ({
              ...route,
              path: route.path.replace(/^\/admin\/?/, ''),
            })), '', 'admin')}
            <Route path="*" element={<AdminEntryRedirect source="ruta-admin-no-registrada" rutasAutorizadas={rutasAdminAutorizadasLog} />} />
          </Route>
        )}

        {isAuthenticated && (authorizedRoutes.privateStandaloneRoutes?.length ?? 0) > 0 && (
          <Route element={<AdminLayout />}>
            {renderRoutes(authorizedRoutes.privateStandaloneRoutes!)}
          </Route>
        )}

        <Route path="*" element={<RedireccionRegistrada to="/public/render/home" origen="ruta-no-registrada-global" detalle={{ autenticado: isAuthenticated, rutasAdmin: authorizedRoutes?.adminRoutes?.length ?? 0, rutasMenuTag: menuTagRoutes.length }} />} />
      </Routes>
    </Suspense>
  );

}

// PR hecho por Gustavo Pereira el 13-02-2026
