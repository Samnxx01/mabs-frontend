import { Navigate, useLocation } from 'react-router-dom';
import { Suspense, useEffect } from 'react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { registrarRedireccion } from '@/app/router/redireccionDiagnostico';
import { ReactNode } from 'react';
import { useAuth } from '../providers/AuthProvider';
import { puedeEntrarPanelAdmin } from '@/app/services/acceso/permisosPantalla';
import { getGovernedLoginPath, getGovernedPublicHomePath } from '@/app/services/governedNavigation';

interface PrivateRouteProps {
  children: ReactNode;
  requireAdmin?: boolean; // Nueva prop opcional
}

export const PrivateRoute = ({ children, requireAdmin = true }: PrivateRouteProps) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();
  const sinPermisoAdmin = requireAdmin && !puedeEntrarPanelAdmin(user?.role);

  useEffect(() => {
    if (!loading && isAuthenticated && sinPermisoAdmin) {
      registrarRedireccion('private-route-sin-rol-admin', { rol: user?.role ?? null }, getGovernedPublicHomePath());
    }
  }, [loading, isAuthenticated, sinPermisoAdmin, user?.role]);

  // Espera la restauracion real de sesion antes de decidir acceso o mostrar la pagina.
  if (loading) return <Precarga mensaje="Preparando tu sesión" />;

  if (!isAuthenticated) {
    return <Navigate to={getGovernedLoginPath()} replace state={{ from: location }} />;
  }
  
  // Solo verificar rol de admin si requireAdmin es true
  if (sinPermisoAdmin) {
    return <Navigate to={getGovernedPublicHomePath()} replace />;
  }

  return <Suspense fallback={<Precarga mensaje="Preparando tu pantalla" />}>{children}</Suspense>;
};
