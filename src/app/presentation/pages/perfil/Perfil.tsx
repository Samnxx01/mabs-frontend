import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Importar servicios y providers con la ruta relativa ajustada
import { useAuth } from '../../../providers/AuthProvider';
import {
    uploadProfileImage,
    getProfileImageBlobUrl,
    getProfileShippingAddress,
    saveProfileShippingAddress,
    type ProfileShippingAddress,
} from '../../../services/clientService';
import { apiFetch } from '../../../services/api';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import type { User, ClientProfile } from '../../../../types/common';
import PerfilClienteForm from '../../components/perfil/PerfilClienteForm';
import { mapPerfilClienteFromApi } from '@/app/utils/mapPerfilClienteFromApi';
import CuentaBancariaForm from '../../components/perfil/CuentaBancariaForm';
import BancosCatalogoAdmin from '../../components/perfil/BancosCatalogoAdmin';
import HistorialPedidosCliente from '../../components/perfil/HistorialPedidosCliente';
import MembresiaPerfil from '../../components/perfil/MembresiaPerfil';
import GeneradorEnlaceSeccion from '../../components/perfil/GeneradorEnlaceSeccion';

// Shadcn UI components
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

// Lucide icons
import { Camera, MapPin, User as UserIcon, Edit, Save, X, Trash2, ArrowLeft, LogOut, AlertTriangle, Loader2, Building, Calendar, Landmark, Link2, Users } from 'lucide-react';
import { getAuthToken } from '@/app/services/sesionService';

// --- INTERFACES ---

interface NavItemProps {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    itemKey: string;
    activeNavItem: string;
    setActiveNavItem: (key: string) => void;
}

interface FieldDisplayProps {
    id: string;
    name: string;
    label: string;
    defaultValue: string;
    readOnly: boolean;
    inputRef?: React.RefObject<HTMLInputElement | null>;
    type?: string;
}

interface ProfileSection {
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isVisible: boolean;
}

// --- CONSTANTES ---
const CONFIRM_LOGOUT_TITLE = 'Cerrar Sesión';
const CONFIRM_LOGOUT_MESSAGE = '¿Estás seguro de que quieres cerrar tu sesión actual?';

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

export default function Perfil(): React.ReactElement {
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
        apiFetch(`${apiBaseUrl}/seguridad/rutas/mis-vistas-marco`, { method: 'GET', useAuth: true, logoutOn401: false })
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

    // Redirección si el usuario no existe
    if (loading) {
        return <div>Cargando usuario...</div>;
    }

    if (!user) {
        navigate(getGovernedLoginPath());
        return <></>;
    }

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
            const data = await apiFetch(`${API_BASE_URL}/perfil/seguridad/visualizando/usuario`, {
                method: 'GET',
                // Un perfil aún no creado/no autorizado se maneja en esta pantalla;
                // no debe convertir una consulta de recurso en cierre de sesión global.
                logoutOn401: false,
            });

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

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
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

    // --- COMPONENTES AUXILIARES ---

    const NavItem: React.FC<NavItemProps> = ({ icon: Icon, label, itemKey, activeNavItem, setActiveNavItem }) => (
        <Button
            variant={activeNavItem === itemKey ? 'default' : 'ghost'}
            className={`w-full h-auto min-h-10 justify-start whitespace-normal text-left font-semibold py-2 ${activeNavItem === itemKey ? '' : 'text-muted-foreground hover:bg-muted'
                }`}
            onClick={() => setActiveNavItem(itemKey)}
        >
            <Icon className="h-4 w-4 mr-3 shrink-0" />
            <span className="min-w-0 break-words">{label}</span>
        </Button>
    );

    const FieldDisplay: React.FC<FieldDisplayProps> = ({ id, name, label, defaultValue, readOnly, inputRef, type = 'text' }) => (
        <div className="space-y-1">
            <Label htmlFor={id} className="text-foreground">{label}</Label>
            <Input
                ref={inputRef}
                id={id}
                name={name}
                type={type}
                defaultValue={defaultValue}
                readOnly={readOnly}
                key={`${id}-${readOnly}-${defaultValue}`}
                className={readOnly
                    ? "border-none shadow-none text-base pl-0 h-auto bg-transparent focus-visible:ring-0 text-foreground"
                    : "text-base bg-background border-border text-foreground"
                }
            />
        </div>
    );

    // Los generadores de enlace se muestran si el techo del rol incluye su vista (parametrizable en «Permisos del techo»).
    const generadorVentasVisible = vistasMenuUsuario.some((p) => p.endsWith('/parametros-ventas/generador-enlace'));
    const generadorReferidosVisible = vistasMenuUsuario.some((p) => p.endsWith('/parametros-referidos/dashboard-de-referidos/generador-enlace'));

    const sections: ProfileSection[] = [
        { key: 'personal', label: 'Información Personal', icon: UserIcon, isVisible: true },
        { key: 'address', label: 'Direcciones de Envío', icon: MapPin, isVisible: true },
        { key: 'photo', label: 'Foto de Perfil', icon: Camera, isVisible: true },
        { key: 'membership', label: 'Membresía', icon: Building, isVisible: true },
        { key: 'linkVentas', label: 'Generador enlace ventas', icon: Link2, isVisible: generadorVentasVisible },
        { key: 'linkReferidos', label: 'Generador enlace referidos', icon: Users, isVisible: generadorReferidosVisible },
        { key: 'banking', label: 'Cuenta Bancaria', icon: Landmark, isVisible: true },
        { key: 'bankCatalog', label: 'Bancos Wompi', icon: Landmark, isVisible: isTenantSuperAdmin },
        { key: 'history', label: 'Historial de Pedidos', icon: Calendar, isVisible: true },
    ];

    const visibleSections = sections.filter((section) => section.isVisible);

    useEffect(() => {
        const exists = visibleSections.some((section) => section.key === activeNavItem);
        if (!exists && visibleSections.length > 0) {
            setActiveNavItem(visibleSections[0].key);
        }
    }, [activeNavItem, visibleSections]);

    return (
        <div className="min-h-screen bg-background flex flex-col items-center py-6 md:py-10 px-4">
            <div className="w-full max-w-6xl">

                {/* Header del Perfil */}
                <Card className="mb-6 md:mb-8 p-4 md:p-6 text-center shadow-lg border-border bg-gradient-to-br from-primary/5 via-background to-primary/5">
                    <CardContent className="flex flex-col items-center justify-center p-0">
                        <div className="relative mb-4 group">
                            <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-background shadow-lg">
                                <AvatarImage
                                    key={previewImage || profileImageBlobUrl}
                                    src={previewImage || profileImageBlobUrl || ""}
                                    alt={localUser.nombre}
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src =
                                            "https://placehold.co/120x120/E8E8E8/5C5C5C?text=U";
                                    }}
                                />
                                <AvatarFallback className="bg-primary/20 text-primary text-2xl md:text-3xl font-bold">
                                    {localUser.nombre?.charAt(0) || 'U'}
                                </AvatarFallback>
                            </Avatar>

                            {imageLoading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-button/30 rounded-full">
                                    <Loader2 className="w-8 h-8 md:w-10 md:h-10 animate-spin text-button-foreground" />
                                </div>
                            )}

                            <Button
                                variant="outline"
                                size="icon"
                                className="absolute bottom-0 right-0 h-8 w-8 md:h-9 md:w-9 rounded-full bg-background border border-border shadow-sm 
                                    opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                onClick={() => setOpenPhotoDialog(true)}
                            >
                                <Camera className="h-3 w-3 md:h-4 md:w-4 text-muted-foreground" />
                                <span className="sr-only">Cambiar foto</span>
                            </Button>
                        </div>
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1">{localUser.nombre}</h1>
                        <div className="text-xs md:text-sm text-muted-foreground">
                            Miembro desde {localUser.fechaCreacion ? new Date(localUser.fechaCreacion).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) : 'N/A'} • Rol: <Badge variant="secondary" className="ml-1">{localUser.rol}</Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Contenido Principal: Navegación y Secciones */}
                <div className="grid grid-cols-1 lg:grid-cols-[17rem_minmax(0,1fr)] gap-4 md:gap-6 items-start">
                    {/* Navegación Lateral */}
                    <Card className="min-w-0 overflow-hidden shadow-sm border-border bg-card lg:sticky lg:top-6">
                        <CardHeader className="pb-3">
                            <Button
                                variant="ghost"
                                className="w-full justify-start text-primary mb-2"
                                onClick={() => navigate(-1)}
                            >
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Volver
                            </Button>
                            <Separator className="bg-border" />
                        </CardHeader>
                        <CardContent className="space-y-1 p-4">
                            {visibleSections.map((section) => (
                                <NavItem
                                    key={section.key}
                                    icon={section.icon}
                                    label={section.label}
                                    itemKey={section.key}
                                    activeNavItem={activeNavItem}
                                    setActiveNavItem={setActiveNavItem}
                                />
                            ))}
                            <div className="hidden">
                            <NavItem
                                icon={UserIcon}
                                label="Información Personal"
                                itemKey="personal"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                            <NavItem
                                icon={MapPin}
                                label="Direcciones de Envío"
                                itemKey="address"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                            <NavItem
                                icon={Camera}
                                label="Foto de Perfil"
                                itemKey="photo"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                            <NavItem
                                icon={Building}
                                label="Membresía"
                                itemKey="membership"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                            {false && (
                                <>
                            <NavItem
                                icon={Landmark}
                                label="Cuenta Bancaria"
                                itemKey="banking"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                            <NavItem
                                icon={Calendar}
                                label="Historial de Pedidos"
                                itemKey="history"
                                activeNavItem={activeNavItem}
                                setActiveNavItem={setActiveNavItem}
                            />
                                </>
                            )}
                            </div>
                            <Button
                                variant="destructive"
                                className="w-full justify-start mt-4"
                                onClick={confirmLogout}
                            >
                                <LogOut className="h-4 w-4 mr-2" /> Cerrar Sesión
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Secciones de Información */}
                    <div className="min-w-0 space-y-4 md:space-y-6">

                        {/* --- Tarjeta de Información Personal --- */}
                        {activeNavItem === 'personal' && (
                            <PerfilClienteForm
                                profile={clientProfile ?? null}
                                profileLoading={profileLoading}
                                onProfileUpdate={async (updatedProfile) => {
                                    setClientProfile(updatedProfile);
                                    syncClientProfile(updatedProfile);
                                    // Recargar el perfil desde el servidor para obtener datos actualizados
                                    await loadClientProfile();
                                }}
                                token={getAuthToken() || undefined}
                            />
                        )}

                        {/* --- Tarjeta de Dirección de Envío --- */}
                        {activeNavItem === 'address' && (
                            <Card className="shadow-sm border-border bg-card">
                                <CardHeader className="flex flex-col md:flex-row md:items-center justify-between pb-2 space-y-2 md:space-y-0">
                                    <CardTitle className="text-lg md:text-xl font-semibold flex items-center gap-2 text-foreground">
                                        <MapPin className="h-5 w-5 text-primary" /> Dirección de Envío
                                    </CardTitle>
                                    {!isEditingAddress ? (
                                        <Button variant="outline" size="sm" onClick={handleEditAddress} disabled={addressLoading}>
                                            <Edit className="h-4 w-4 mr-2" /> {shippingAddress?.configurada ? 'Editar' : 'Agregar dirección'}
                                        </Button>
                                    ) : (
                                        <div className="flex gap-2">
                                            <Button variant="outline" size="sm" onClick={handleCancelAddress} disabled={addressSaving}>
                                                <X className="h-4 w-4 mr-2" /> Cancelar
                                            </Button>
                                            <Button size="sm" onClick={() => void handleSaveAddress()} disabled={addressSaving}>
                                                {addressSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Guardar
                                            </Button>
                                        </div>
                                    )}
                                </CardHeader>
                                <CardContent className="space-y-4 pt-4">
                                    {!addressLoading && !shippingAddress?.configurada && (
                                        <div className="flex items-start gap-2 rounded-md border border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
                                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                            <span>No tienes una dirección de envío parametrizada. Debes registrarla antes de continuar una compra.</span>
                                        </div>
                                    )}
                                    {addressLoading && (
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Loader2 className="h-4 w-4 animate-spin" /> Consultando dirección y tercero...
                                        </div>
                                    )}
                                    <FieldDisplay
                                        id="direccion"
                                        name="direccion"
                                        label="Dirección Completa"
                                        defaultValue={shippingAddress?.nomenclatura || localUser.direccion || ''}
                                        readOnly={!isEditingAddress}
                                        inputRef={direccionRef}
                                    />
                                    {shippingAddress?.configurada && (shippingAddress.ciudad || shippingAddress.departamento) && (
                                        <p className="text-sm text-muted-foreground">
                                            {[shippingAddress.ciudad, shippingAddress.departamento, shippingAddress.pais].filter(Boolean).join(', ')}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {/* Sección de Foto de Perfil */}
                        {activeNavItem === 'photo' && (
                            <Card className="shadow-sm border-border bg-card p-6 text-center">
                                <p className="text-base md:text-lg text-muted-foreground">
                                    Haz clic en el botón de la cámara sobre tu foto de perfil para actualizarla, o usa el botón de abajo.
                                </p>
                                <Button className="mt-4" onClick={() => setOpenPhotoDialog(true)}>
                                    <Camera className="h-4 w-4 mr-2" /> Abrir Gestor de Fotos
                                </Button>
                            </Card>
                        )}

                        {/* Otras secciones pendientes */}
                        {activeNavItem === 'banking' && (
                            <CuentaBancariaForm token={getAuthToken() || undefined} />
                        )}
                        {activeNavItem === 'bankCatalog' && isTenantSuperAdmin && (
                            <BancosCatalogoAdmin token={getAuthToken() || undefined} />
                        )}
                        {activeNavItem === 'history' && (
                            <HistorialPedidosCliente />
                        )}
                        {activeNavItem === 'membership' && (
                            <MembresiaPerfil />
                        )}
                        {activeNavItem === 'linkVentas' && <GeneradorEnlaceSeccion tipo="ventas" />}
                        {activeNavItem === 'linkReferidos' && <GeneradorEnlaceSeccion tipo="referidos" />}
                        {!['personal', 'address', 'photo', 'banking', 'bankCatalog', 'history', 'membership', 'linkVentas', 'linkReferidos'].includes(activeNavItem) && (
                            <Card className="shadow-sm border-border bg-card p-6 text-center">
                                <p className="text-base md:text-lg font-semibold text-muted-foreground">
                                    {localUser.nombre} - Contenido de {activeNavItem.charAt(0).toUpperCase() + activeNavItem.slice(1)}.
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Esta sección está pendiente de implementación.
                                </p>
                            </Card>
                        )}

                    </div>
                </div>
            </div>

            {/* --- MODALES --- */}

            {/* DIALOGO DE CONFIRMACIÓN (Cerrar Sesión) */}
            <Dialog open={openConfirmDialog} onOpenChange={setOpenConfirmDialog}>
                <DialogContent className="sm:max-w-xs text-center p-6 bg-card border-border">
                    <DialogHeader className="flex items-center space-y-3">
                        <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
                        <DialogTitle className="text-xl font-bold pt-2 text-foreground">
                            {CONFIRM_LOGOUT_TITLE}
                        </DialogTitle>
                    </DialogHeader>

                    <p className="text-muted-foreground mt-2 text-sm">
                        {CONFIRM_LOGOUT_MESSAGE}
                    </p>

                    <DialogFooter className="mt-4 flex justify-center gap-3">
                        <Button variant="outline" onClick={() => setOpenConfirmDialog(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={handlePerformLogout} variant="destructive">
                            Sí, Cerrar Sesión
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* DIALOGO DE SUBIR/ACTUALIZAR FOTO */}
            <Dialog open={openPhotoDialog} onOpenChange={setOpenPhotoDialog}>
                <DialogContent className="sm:max-w-xs text-center bg-card border-border">
                    <DialogHeader className="flex items-center space-y-3">
                        <Camera className="h-8 w-8 text-primary" />
                        <DialogTitle className="text-foreground">
                            Subir Foto de Perfil
                        </DialogTitle>
                    </DialogHeader>
                    <div className="my-4">
                        <div className="relative w-32 h-32 md:w-40 md:h-40 mx-auto mb-3">
                            <Avatar className="w-32 h-32 md:w-40 md:h-40 border-4 border-primary/20 mx-auto">
                                <AvatarImage src={previewImage || undefined} alt="Preview" />
                                <AvatarFallback className="bg-primary text-primary-foreground text-3xl md:text-4xl font-semibold">
                                    {localUser.nombre ? localUser.nombre[0].toUpperCase() : 'U'}
                                </AvatarFallback>
                            </Avatar>
                            {isUploading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-button/50 rounded-full">
                                    <Loader2 className="h-8 w-8 md:h-10 md:w-10 text-button-foreground animate-spin" />
                                </div>
                            )}
                        </div>
                        <div className="grid w-full max-w-xs items-center gap-1.5 mx-auto">
                            <Label htmlFor="picture" className="text-foreground">
                                Subir una nueva foto
                            </Label>
                            <Input
                                id="picture"
                                type="file"
                                onChange={handleFileSelect}
                                accept="image/*"
                                className="bg-background border-border text-foreground"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Asegúrate que la imagen sea clara y tenga un buen enfoque.
                        </p>
                    </div>

                    <DialogFooter className="flex flex-col md:flex-row justify-between gap-2 pt-0">
                        <Button
                            variant="destructive"
                            onClick={handleDeletePhoto}
                            disabled={!previewImage && !profileImageBlobUrl}
                            className="w-full md:w-auto"
                        >
                            <Trash2 className="h-4 w-4 mr-2" /> Eliminar
                        </Button>
                        <Button
                            onClick={handleUploadImage}
                            disabled={isUploading || !imageFile}
                            className="w-full md:w-auto"
                        >
                            {isUploading ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Subiendo...
                                </>
                            ) : (
                                'Confirmar Subida'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
