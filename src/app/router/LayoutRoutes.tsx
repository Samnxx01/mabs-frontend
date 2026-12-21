import { componentMap } from './componentMap';
import DynamicPageErrorBoundary from './DynamicPageErrorBoundary';
import { useDestinoInicial } from './hooks/useDestinoInicial';
import { Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom';
import { useEffect, useRef, ReactElement, lazy, Suspense } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import MarcadorConsumoVista from './MarcadorConsumoVista';
import { registeredComponentRoute } from './registeredComponentRoute';
import { normalizeAdminRouteComponent } from '@/app/services/routeService';
import { registrarRedireccion } from '@/app/router/redireccionDiagnostico';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { persistHybridSpaPath } from '@/app/services/api';
import { toast } from 'react-toastify';
import PublicLayout from '@/app/presentation/layouts/PublicLayout';
import AuthLayout from '@/app/presentation/layouts/AuthLayout';
import LoadingScreen from '@/app/presentation/components/common/LoadingScreen';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useLayoutRoutes } from './hooks/useLayoutRoutes';
import type { RouteConfig } from './hooks/layoutRoutesTipos';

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
    const targetPath = useDestinoInicial(user);

    if (!targetPath) {
        return <LoadingScreen />;
    }

    return <Navigate to={targetPath} replace />;
}

// —— Comparación de rutas ————————————————————————————————————————————————————————————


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


export default function LayoutRoutes(): ReactElement {
  const {
    location,
    authorizedRoutes,
    menuTagRoutes,
    routeLoadError,
    user,
    isAuthenticated,
  } = useLayoutRoutes();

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
      // El backend identifica la vista por el path guardado: el recortado (sin /admin) no resuelve ninguna ruta.
      const vistaConsumidora = route.pathGuardado || routeFullPath;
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
            <MarcadorConsumoVista componente={resolvedComponent || route.component} ruta={vistaConsumidora} enabled={!hasChildren}>
              <Suspense fallback={<Precarga mensaje="Cargando página" />}><LazyComponent /></Suspense>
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
