import { Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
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
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const sinPermisoAdmin = requireAdmin && !puedeEntrarPanelAdmin(user?.role);

  useEffect(() => {
    if (isAuthenticated && sinPermisoAdmin) {
      registrarRedireccion('private-route-sin-rol-admin', { rol: user?.role ?? null }, getGovernedPublicHomePath());
    }
  }, [isAuthenticated, sinPermisoAdmin, user?.role]);

  if (!isAuthenticated) {
    return <Navigate to={getGovernedLoginPath()} replace state={{ from: location }} />;
  }
  
  // Solo verificar rol de admin si requireAdmin es true
  if (sinPermisoAdmin) {
    return <Navigate to={getGovernedPublicHomePath()} replace />;
  }

  return <>{children}</>;
};
