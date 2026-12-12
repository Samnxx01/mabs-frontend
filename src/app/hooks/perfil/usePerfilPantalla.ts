/**
 * Estado y acciones de la pantalla de perfil: sesión, secciones visibles, datos, foto y cierre de sesión.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { usePerfilDatosEnVivo } from '@/app/hooks/perfil/usePerfilDatosEnVivo';
import { useFotoPerfilEnVivo } from '@/app/hooks/perfil/useFotoPerfilEnVivo';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { getAuthToken } from '@/app/services/sesionService';
import { construirSeccionesPerfil, visibilidadGeneradores } from '@/app/services/perfil/seccionesPerfil';

export function usePerfilPantalla() {
    const { user, logout, isAuthenticated, loading, syncClientProfile } = useAuth();
    const navigate = useNavigate();

    // --- ESTADOS DE GESTIÓN DE UI Y DATOS ---
    const [activeNavItem, setActiveNavItem] = useState<string>('personal');
    const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
    const datos = usePerfilDatosEnVivo({ user, habilitado: isAuthenticated && !loading, syncClientProfile });
    const foto = useFotoPerfilEnVivo({ contextoKey: datos.contextoKey, habilitado: isAuthenticated && !loading });
    const isTenantSuperAdmin = Boolean(String(user?.auth?.tenantScope?.tenantSuperAdminId || user?.tenantSuperAdminId || '').trim());
    const confirmLogout = () => setOpenConfirmDialog(true);
    const handlePerformLogout = async () => {
        setOpenConfirmDialog(false);
        try {
            await logout();
            toast.success('Sesion cerrada exitosamente.');
            navigate(getGovernedLoginPath());
        } catch (error) { toast.error((error as Error).message || 'Error al cerrar sesion.'); }
    };

    const generadores = visibilidadGeneradores(datos.vistasMenuUsuario);
    const visibleSections = construirSeccionesPerfil({ ...generadores, tenantSuperAdmin: isTenantSuperAdmin });

    // Si la sección activa deja de estar visible se pasa a la primera durante el render (sin cuadro intermedio).
    const activaVisible = visibleSections.some((section) => section.key === activeNavItem);
    if (!activaVisible && visibleSections.length > 0) {
        setActiveNavItem(visibleSections[0].key);
    }

    return {
        ...datos,
        ...foto,
        user,
        loading,
        activeNavItem,
        setActiveNavItem,
        openConfirmDialog,
        setOpenConfirmDialog,
        isTenantSuperAdmin,
        visibleSections,
        confirmLogout,
        handlePerformLogout,
        loginPath: getGovernedLoginPath,
        volver: () => navigate(-1),
        obtenerToken: () => getAuthToken() || undefined,
    };
}
