import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { uploadProfileImage, getProfileImageBlobUrl, getProfileShippingAddress, saveProfileShippingAddress, type ProfileShippingAddress } from '@/app/services/clientService';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { getSeguridadRutasMisVistasMarco, getPerfilSeguridadVisualizandoUsuario } from '@/app/services/perfil/perfilService';
import { mapPerfilClienteFromApi } from '@/app/utils/mapPerfilClienteFromApi';
import type { User, ClientProfile } from '@/types/common';
import { usePerfilRealtime } from '@/app/realtime/usePerfilRealtime';

// Datos de usuario de ejemplo
const DEFAULT_USER_DATA: User = {
    _id: '',
    nombre: '',
    apellido: '',
    correo: '',
    rol: 'CLIENTE',
    estado: 'activo',
    role: 'CLIENTE',
    telefono: '',
    direccion: '',
};

/** Estado y acciones del perfil; la vista consume este modelo de presentacion. */
export function usePerfil() {
    const { user, logout, isAuthenticated, loading, syncClientProfile } = useAuth();
    const navigate = useNavigate();



    // --- ESTADOS DE GESTIÓN DE UI Y DATOS ---
    const [localUser, setLocalUser] = useState<User>(user || DEFAULT_USER_DATA);
    const [isEditingAddress, setIsEditingAddress] = useState<boolean>(false);
    const [activeNavItem, setActiveNavItem] = useState<string>('personal');
    const [clientProfile, setClientProfile] = useState<ClientProfile | null | undefined>(undefined);
    const [profileLoading, setProfileLoading] = useState(true);
    const [shippingAddress, setShippingAddress] = useState<ProfileShippingAddress | null>(null);
    const [addressLoading, setAddressLoading] = useState(false);
    const [addressSaving, setAddressSaving] = useState(false);
    const addressAlertShownRef = useRef(false);
    // Vistas del techo del rol (donde está parametrizado el marco afiliado); no depende de los menu tags.
    const [vistasMenuUsuario, setVistasMenuUsuario] = useState<string[]>([]);

    useEffect(() => {
        let activo = true;
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';
        getSeguridadRutasMisVistasMarco(apiBaseUrl)
            .then((res: { data?: Array<{ path?: string }> } | null) => {
                if (!activo) return;
                const paths = (Array.isArray(res?.data) ? res.data : [])
                    .map((v) => String(v?.path || '').trim().replace(/\/+$/, '').toLowerCase())
                    .filter(Boolean);
                setVistasMenuUsuario(paths);
            })
            .catch(() => { if (activo) setVistasMenuUsuario([]); });
        return () => { activo = false; };
    }, [user]);

    // Refs para inputs no controlados (solo dirección)
    const direccionRef = useRef<HTMLInputElement>(null);

    // Estados de Foto de Perfil
    const [openPhotoDialog, setOpenPhotoDialog] = useState<boolean>(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState<boolean>(false);
    const [cacheBuster, setCacheBuster] = useState<number>(Date.now());
    const [profileImageBlobUrl, setProfileImageBlobUrl] = useState<string | null>(null);
    const [openConfirmDialog, setOpenConfirmDialog] = useState<boolean>(false);
    const [imageLoading, setImageLoading] = useState<boolean>(false);

    const tenantSuperAdminScopeId = String(
        user?.auth?.tenantScope?.tenantSuperAdminId ||
        user?.tenantSuperAdminId ||
        ''
    ).trim();
    const isTenantSuperAdmin = Boolean(tenantSuperAdminScopeId);

    useEffect(() => {
        if (!loading && !user) navigate(getGovernedLoginPath());
    }, [loading, user, navigate]);

    // Sincronizar localUser con el AuthProvider.user
    useEffect(() => {
        if (user) {
            setLocalUser(user);
        }
    }, [user]);

    // --- LÓGICA DE CARGA DE IMAGEN DEL SERVIDOR ---
    useEffect(() => {
  if (loading || !isAuthenticated) return;

  let isMounted = true;

  const loadImage = async () => {
    try {
      setImageLoading(true);
      const blobUrl = await getProfileImageBlobUrl();  // ⬅️ aquí pega a /api/imgPerfil/ver
      if (isMounted) setProfileImageBlobUrl(blobUrl);
    } catch (err) {
      console.error("❌ Error cargando imagen:", err);
      if (isMounted) setProfileImageBlobUrl(null);
    } finally {
      if (isMounted) setImageLoading(false);
    }
  };

  loadImage();

  return () => {
    isMounted = false;
  };
}, [loading, isAuthenticated, cacheBuster]); // ⬅️ sin user._id

    // --- CARGAR DATOS DEL PERFIL DEL CLIENTE ---
    const loadClientProfile = async () => {
        setProfileLoading(true);
        try {
            const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
            const data = await getPerfilSeguridadVisualizandoUsuario(API_BASE_URL);

            if (data?.ok && data.perfil) {
                const mapped = mapPerfilClienteFromApi(data.perfil);
                setClientProfile(mapped);
                syncClientProfile(mapped);
            } else {
                setClientProfile(null);
            }
        } catch (error) {
            console.error('Error al cargar perfil del cliente:', error);
            setClientProfile(null);
        } finally {
            setProfileLoading(false);
        }
    };

    usePerfilRealtime(isAuthenticated && !loading, loadClientProfile);
    usePerfilRealtime(isAuthenticated && !loading, async () => {
        const response = await getProfileShippingAddress();
        setShippingAddress(response.direccion);
        setLocalUser(prev => ({ ...prev, direccion: response.direccion?.nomenclatura || '' }));
    }, 'direccion');
    usePerfilRealtime(isAuthenticated && !loading, async () => {
        setCacheBuster(Date.now());
    }, 'foto');

    useEffect(() => {
        if (isAuthenticated && !loading) {
            loadClientProfile();
        }
    }, [isAuthenticated, loading]);

    useEffect(() => {
        if (!isAuthenticated || loading || !clientProfile?._id) return;

        let active = true;
        const loadAddress = async () => {
            setAddressLoading(true);
            try {
                const response = await getProfileShippingAddress();
                if (!active) return;
                setShippingAddress(response.direccion);
                setLocalUser((prev) => ({
                    ...prev,
                    direccion: response.direccion?.nomenclatura || '',
                }));
                if (response.requiereDireccion && !addressAlertShownRef.current) {
                    addressAlertShownRef.current = true;
                    toast.warning(response.alerta || 'Debes parametrizar una dirección de envío.');
                }
            } catch (error) {
                if (!active) return;
                console.error('[Perfil] Error cargando la dirección relacionada al tercero:', error);
                setShippingAddress(null);
            } finally {
                if (active) setAddressLoading(false);
            }
        };

        void loadAddress();
        return () => {
            active = false;
        };
    }, [
        isAuthenticated,
        loading,
        clientProfile?._id,
        clientProfile?.paisId,
        clientProfile?.departamentoId,
        clientProfile?.ciudadId,
    ]);

    // --- HANDLERS DE EDICIÓN DE DATOS ---

    const handleEditAddress = () => {
        if (!clientProfile?._id) {
            toast.warning('Primero debes crear la información personal del perfil.');
            return;
        }
        setIsEditingAddress(true);
    };

    const handleSaveAddress = async () => {
        const direccion = direccionRef.current?.value?.trim() || '';
        if (!direccion) {
            toast.warning('Ingresa la nomenclatura completa de la dirección.');
            direccionRef.current?.focus();
            return;
        }

        setAddressSaving(true);
        try {
            const response = await saveProfileShippingAddress({ direccion });
            setShippingAddress(response.direccion);
            setLocalUser(prev => ({ ...prev, direccion: response.direccion.nomenclatura }));
            addressAlertShownRef.current = true;
            setIsEditingAddress(false);
            toast.success(response.msg || 'Dirección de envío actualizada y relacionada con terceros.');
        } catch (error) {
            console.error('[Perfil] Error guardando la dirección relacionada al tercero:', error);
            toast.error((error as Error).message || 'No fue posible guardar la dirección de envío.');
        } finally {
            setAddressSaving(false);
        }
    };

    const handleCancelAddress = () => {
        setIsEditingAddress(false);
    };

    // --- LOGOUT Y FOTO DE PERFIL ---

    const confirmLogout = () => setOpenConfirmDialog(true);

    const handlePerformLogout = async () => {
        setOpenConfirmDialog(false);
        try {
            await logout();
            toast.success('Sesión cerrada exitosamente.');
            setTimeout(() => navigate(getGovernedLoginPath()), 500);
        } catch (error) {
            toast.error((error as Error).message || 'Error al cerrar sesión.');
        }
    };

    const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setPreviewImage(URL.createObjectURL(file));
            setImageFile(file);
            setOpenPhotoDialog(true);
        }
    };

    const handleUploadImage = async () => {
        if (!imageFile) {
            toast.error('Error: No se seleccionó ningún archivo.');
            return;
        }

        setIsUploading(true);
        setOpenPhotoDialog(false);

        const formData = new FormData();
        formData.append('img', imageFile);

        try {
            await uploadProfileImage(formData);
            setCacheBuster(Date.now());
            toast.success('Foto de perfil actualizada.');
        } catch (error) {
            toast.error((error as Error).message || 'Error al subir la imagen.');
        } finally {
            setIsUploading(false);
            setPreviewImage(null);
            setImageFile(null);
        }
    };

    const handleDeletePhoto = () => {
        setPreviewImage(null);
        setImageFile(null);
        setOpenPhotoDialog(false);
        toast.success("Foto de perfil eliminada.");
    };

    // Los generadores de enlace se muestran si el techo del rol incluye su vista (parametrizable en «Permisos del techo»).
    const generadorVentasVisible = vistasMenuUsuario.some((p) => p.endsWith('/parametros-ventas/generador-enlace'));
    const generadorReferidosVisible = vistasMenuUsuario.some((p) => p.endsWith('/parametros-referidos/dashboard-de-referidos/generador-enlace'));

    const availableSectionKeys = [
        'personal', 'address', 'photo', 'membership',
        ...(generadorVentasVisible ? ['linkVentas'] : []),
        ...(generadorReferidosVisible ? ['linkReferidos'] : []),
        'banking', ...(isTenantSuperAdmin ? ['bankCatalog'] : []), 'history',
    ];
    useEffect(() => {
        if (!availableSectionKeys.includes(activeNavItem)) setActiveNavItem(availableSectionKeys[0]);
    }, [activeNavItem, generadorVentasVisible, generadorReferidosVisible, isTenantSuperAdmin]);

    const handleProfileUpdate = async (updatedProfile: ClientProfile) => {
        setClientProfile(updatedProfile);
        syncClientProfile(updatedProfile);
        await loadClientProfile();
    };

    return { user, loading, navigate, localUser, isEditingAddress, activeNavItem, setActiveNavItem,
        clientProfile, profileLoading, shippingAddress, addressLoading, addressSaving, direccionRef,
        openPhotoDialog, setOpenPhotoDialog, previewImage, imageFile, isUploading, profileImageBlobUrl,
        openConfirmDialog, setOpenConfirmDialog, imageLoading, isTenantSuperAdmin, generadorVentasVisible,
        generadorReferidosVisible, handleEditAddress, handleSaveAddress, handleCancelAddress, confirmLogout,
        handlePerformLogout, handleFileSelect, handleUploadImage, handleDeletePhoto, handleProfileUpdate };
}
