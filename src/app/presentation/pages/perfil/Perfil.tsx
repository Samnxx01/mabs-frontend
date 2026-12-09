import { usePerfilDatos } from '@/app/hooks/perfil/usePerfilDatos';
import { useFotoPerfil } from '@/app/hooks/perfil/useFotoPerfil';
import Precarga from '@/app/presentation/components/common/Precarga';
import React,{ useState,useEffect } from 'react';
import { Navigate,useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Importar servicios y providers con la ruta relativa ajustada
import { useAuth } from '../../../providers/AuthProvider';

import { getGovernedLoginPath } from '@/app/services/governedNavigation';

import PerfilClienteForm from '../../components/perfil/PerfilClienteForm';

import CuentaBancariaForm from '../../components/perfil/CuentaBancariaForm';
import BancosCatalogoAdmin from '../../components/perfil/BancosCatalogoAdmin';
import HistorialPedidosCliente from '../../components/perfil/HistorialPedidosCliente';
import MembresiaPerfil from '../../components/perfil/MembresiaPerfil';
import GeneradorEnlaceSeccion from '../../components/perfil/GeneradorEnlaceSeccion';

// Shadcn UI components
import { Card,CardContent,CardHeader,CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar,AvatarFallback,AvatarImage } from '@/components/ui/avatar';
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
import { Camera,MapPin,User as UserIcon,Edit,Save,X,Trash2,ArrowLeft,LogOut,AlertTriangle,Loader2,Building,Calendar,Landmark,Link2,Users } from 'lucide-react';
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

// --- COMPONENTES AUXILIARES (fuera de Perfil para que React no los vuelva a montar en cada render) ---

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

export default function Perfil(): React.ReactElement {
    const { user, logout, isAuthenticated, loading, syncClientProfile } = useAuth();
    const navigate = useNavigate();

    // --- ESTADOS DE GESTIÓN DE UI Y DATOS ---
    const [activeNavItem, setActiveNavItem] = useState('personal');
    const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
    const {
        contextoKey, localUser, clientProfile, profileLoading, shippingAddress,
        addressLoading, addressSaving, isEditingAddress, direccionRef, vistasMenuUsuario,
        handleEditAddress, handleSaveAddress, handleCancelAddress, onProfileUpdate,
    } = usePerfilDatos({ user, habilitado: isAuthenticated && !loading, syncClientProfile });
    const {
        openPhotoDialog, setOpenPhotoDialog, previewImage, profileImageBlobUrl,
        imageLoading, isUploading, handleFileSelect, handleUploadImage, handleDeletePhoto, hasImage,
    } = useFotoPerfil({ contextoKey, habilitado: isAuthenticated && !loading });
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

    // Los retornos anticipados van después de todos los hooks: así su orden no cambia al cerrar sesión.
    if (loading) {
        return <Precarga mensaje="Cargando tu perfil" />;
    }

    if (!user) {
        return <Navigate to={getGovernedLoginPath()} />;
    }

    return (
        <div className="min-h-screen bg-background flex flex-col items-center py-6 md:py-10 px-4">
            <div className="w-full max-w-6xl">

                {/* Header del Perfil */}
                <Card className="mb-6 md:mb-8 p-4 md:p-6 text-center shadow-lg border-border bg-gradient-to-br from-primary/5 via-background to-primary/5">
                    <CardContent className="flex flex-col items-center justify-center p-0">
                        <div className="relative mb-4 group">
                            <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-background shadow-lg">
                                <AvatarImage
                                    key={previewImage || profileImageBlobUrl || undefined}
                                    src={previewImage || profileImageBlobUrl || ""}
                                    alt={localUser.nombre ?? ''}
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
                                key={contextoKey}
                                scopeKey={contextoKey}
                                profile={clientProfile ?? null}
                                profileLoading={profileLoading}
                                onProfileUpdate={onProfileUpdate}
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
                                        <Precarga variante="seccion" mensaje="Consultando dirección y tercero" />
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
                            <CuentaBancariaForm token={getAuthToken() || undefined} scopeKey={contextoKey} />
                        )}
                        {activeNavItem === 'bankCatalog' && isTenantSuperAdmin && (
                            <BancosCatalogoAdmin token={getAuthToken() || undefined} scopeKey={contextoKey} />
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
                            disabled={isUploading || !hasImage}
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
