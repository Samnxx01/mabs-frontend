import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { resolverRolRegistro, prepararRegistroSinParametros } from '@/app/utils/registroNavigation';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';

import { registerClient } from '../../../services/clientService';
import { useTurnstile } from '@/app/hooks/useTurnstile';

// Shadcn UI components
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiFetch } from '@/app/services/api';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';

// Lucide icons
import { Loader2, AlertTriangle, UserPlus, Eye, EyeOff } from 'lucide-react';

// --- Interfaces ---
interface RegisterFormData {
    email: string;
    password: string;
    confirmPassword: string;
}

interface ClientData {
    email: string;
    password: string;
    rol: string;
}

interface RegisterError {
    status?: number;
    response?: {
        status?: number;
    };
    message?: string;
}

// --- Constantes y Esquemas ---
const EMPTY_FIELDS_MESSAGE = 'Por favor, completa todos los campos requeridos.';
const CRITICAL_ERROR_TITLE = 'Error del Servidor';

// Schema Extendido: Incluye confirmPassword y validación de coincidencia
const registerSchema = z.object({
    email: z.string().trim().toLowerCase().email('Debe ser un correo electrónico válido').min(1, 'El correo es obligatorio'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
})
    .refine((data) => data.password === data.confirmPassword, {
        message: 'Las contraseñas no coinciden.',
        path: ['confirmPassword'],
    });


export default function Registro(): React.ReactElement {
    const captcha = useTurnstile('register');
    const navigate = useNavigate();
    const location = useLocation();
    const rolCorporativoRegistro = resolverRolRegistro(location.search, location.state);
    useLayoutEffect(() => {
        if (!location.search) return;
        capturePublicAttributionFromSearch(location.search);
        const limpio = prepararRegistroSinParametros(location.pathname, location.search, location.state);
        navigate({ pathname: limpio.pathname, search: '', hash: location.hash }, { replace: true, state: limpio.state });
    }, [location.pathname, location.search, location.hash, location.state, navigate]);

    // --- ESTADO DE CONTROL DE LA UI ---
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [checkingEmail, setCheckingEmail] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);

    // Estado para el Dialog (Errores críticos)
    const [dialogOpen, setDialogOpen] = useState<boolean>(false);
    const [dialogMessage, setDialogMessage] = useState<string>('');

    // Inicializar useForm
    const form = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            email: '',
            password: '',
            confirmPassword: '',
        }
    });

    useEffect(() => {
        const fetchPublicLogo = async (): Promise<void> => {
            try {
                const logoRes = await fetchSplashLogo(false);
                const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
                setLogoUrl(nextLogoUrl);
            } catch (error) {
                console.warn('No se pudo cargar el logo publico para registro:', error);
                setLogoUrl(null);
            }
        };

        void fetchPublicLogo();
    }, []);

    useEffect(() => {
        const fetchLoginBackground = async (): Promise<void> => {
            try {
                const branding = await obtenerBrandingPublico();
                const loginBackground = branding?.widgets?.loginBackground;
                const nextBackgroundUrl = normalizeImageRenderUrl(loginBackground?.imageUrl);

                if (loginBackground?.enabled !== false && nextBackgroundUrl) {
                    setBackgroundUrl(nextBackgroundUrl);
                }
            } catch (error) {
                console.warn('No se pudo cargar el fondo publico para registro (mismo que login):', error);
                setBackgroundUrl(null);
            }
        };

        void fetchLoginBackground();
    }, []);

    const comprobarCorreo = async (): Promise<boolean> => {
        const correo = form.getValues('email').trim().toLowerCase();
        if (!z.string().email().safeParse(correo).success) return false;
        setCheckingEmail(true);
        try {
            const data = await apiFetch('/api/registro/correo-disponible?correo=' + encodeURIComponent(correo), { method: 'GET', logoutOn401: false });
            if (form.getValues('email').trim().toLowerCase() !== correo) return false;
            if (!data.disponible) {
                form.setError('email', { type: 'manual', message: 'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.' });
                return false;
            }
            form.clearErrors('email');
            return true;
        } finally { setCheckingEmail(false); }
    };

    const handleCloseDialog = (): void => {
        setDialogOpen(false);
        setDialogMessage('');
    };

    // --- FUNCIÓN PARA CAMPOS VACÍOS O VALIDACIÓN FALLIDA (onInvalid) ---
    const onFormInvalid = (errors: any): void => {
        setIsSubmitting(false);
        const errorMessage = errors.confirmPassword?.message || EMPTY_FIELDS_MESSAGE;
        toast.error(errorMessage);
    };

    // --- Lógica de envío SÓLO si el formulario es válido (onValidSubmit) ---
    const onValidSubmit = async (data: RegisterFormData): Promise<void> => {
        if (!captcha.ready) { toast.warning('Completa la verificación de seguridad.'); return; }
        setIsSubmitting(true);
        setDialogOpen(false);

        // Prepara los datos para la API
        const clientData: ClientData = {
            email: data.email.trim().toLowerCase(),
            password: data.password,
            rol: rolCorporativoRegistro,
        };

        try {
            if (!(await comprobarCorreo())) { setIsSubmitting(false); return; }
            await registerClient({ ...clientData, turnstileToken: captcha.token });

            // Éxito: Mostrar Toast y Redirigir
            toast.success('¡Registro exitoso! Redirigiendo a Login...');

            setTimeout(() => {
                navigate(getGovernedLoginPath());
            }, 1000);
            return;

        } catch (error) {
            captcha.reset();
            console.error("Error en Registro:", error);
            setIsSubmitting(false);

            const err = error as RegisterError;
            // --- MANEJO DE ERRORES DEL API ---

            // 1. Error de Correo Existente (ej. 409 Conflict)
            const status = err.status || err.response?.status;
            const isConflictError = status === 409 || (err.message && err.message.toLowerCase().includes('correo en uso'));

            if (isConflictError) {
                form.setError('email', { type: 'manual', message: 'Este correo ya está registrado.' });
                toast.error('Este correo ya está registrado. Intenta iniciar sesión.');
                return;

            } else {
                // 2. Error Crítico: Usamos Dialog Minimalista
                const userFriendlyMessage = err.message || 'Error al registrar. Intenta más tarde.';
                setDialogMessage(userFriendlyMessage);
                setDialogOpen(true);
            }
        }
    };


    return (
        <div
            className="relative flex justify-center items-center min-h-screen bg-background bg-center bg-cover p-4 sm:p-6"
            style={{
                backgroundImage: backgroundUrl
                    ? `linear-gradient(hsl(var(--foreground) / .18), hsl(var(--foreground) / .18)), url("${backgroundUrl}")`
                    : undefined
            }}
        >
            {backgroundUrl ? <div className="absolute inset-0 bg-background/20 backdrop-blur-[1px]" /> : null}

            {/* --- DIALOG DE ERROR CRÍTICO --- */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="w-[300px] rounded-lg text-center p-6 bg-card border-border">
                    <DialogHeader className="flex items-center space-y-3">
                        <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />

                        <DialogTitle id="error-dialog-title" className="text-xl font-bold pt-2 text-foreground">
                            {CRITICAL_ERROR_TITLE}
                        </DialogTitle>
                    </DialogHeader>

                    <p className="text-muted-foreground mt-2">
                        {dialogMessage}
                    </p>

                    <DialogFooter className="mt-4 flex justify-center">
                        <Button
                            type="button"
                            onClick={handleCloseDialog}
                            variant="outline"
                        >
                            Entendido
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Contenedor del Formulario — mismo contraste que Login */}
            <Card className="relative z-10 w-full max-w-md shadow-2xl border-border bg-card/95 backdrop-blur">
                <CardContent className="p-6 sm:p-8 flex flex-col items-center">

                    {/* Logo con adaptación dark/light */}
                    {logoUrl ? (
                        <div className="mb-4 p-4 rounded-full bg-primary/10 dark:bg-primary/20">
                            <ImagenDinamica
                                src={logoUrl}
                                alt="Logo"
                                className="h-16 w-auto object-contain"
                                onError={() => setLogoUrl(null)}
                            />
                        </div>
                    ) : null}

                    {/* Icono decorativo */}
                    <div className="mb-4 p-3 rounded-full bg-secondary/25">
                        <UserPlus className="w-6 h-6 text-secondary-foreground" />
                    </div>

                    <h1 className="text-2xl font-semibold mb-1 text-center text-foreground">
                        Regístrate
                    </h1>
                    <p className="text-sm text-muted-foreground mb-6 text-center">
                        Únete a la comunidad Mabs by Gabs
                    </p>

                    {/* Formulario */}
                    <Form {...form}>
                        <form
                            onSubmit={form.handleSubmit(onValidSubmit, onFormInvalid)}
                            className="space-y-4 w-full"
                        >

                            {/* Campo Correo */}
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-foreground">Correo electrónico</FormLabel>
                                        <FormControl>
                                            <Input 
                                                type="email" 
                                                placeholder="ejemplo@correo.com" 
                                                className="bg-background border-input focus:border-primary focus:ring-primary"
                                                {...field}
                                                onBlur={() => { field.onBlur(); void comprobarCorreo().catch(() => form.setError("email", { type: "manual", message: "No se pudo validar el correo. Intenta nuevamente." })); }}
                                                onChange={(e) => { field.onChange(e); form.clearErrors("email"); }} 
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Campo Contraseña */}
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-foreground">Contraseña</FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input 
                                                type={showPassword ? "text" : "password"} 
                                                placeholder="Mínimo 8 caracteres" 
                                                autoComplete="new-password" className="pr-12 bg-background border-input focus:border-primary focus:ring-primary"
                                                {...field} 
                                            />
                                            </FormControl>
                                            <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Campo Confirmar Contraseña */}
                            <FormField
                                control={form.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-foreground">Confirmar Contraseña</FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input 
                                                type={showConfirmPassword ? "text" : "password"} 
                                                placeholder="Repite la contraseña" 
                                                autoComplete="new-password" className="pr-12 bg-background border-input focus:border-primary focus:ring-primary"
                                                {...field} 
                                            />
                                            </FormControl>
                                            <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground" aria-label={showConfirmPassword ? 'Ocultar confirmación de contraseña' : 'Mostrar confirmación de contraseña'} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword(v => !v)}>{showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Botón de Enviar */}
                            {captcha.widget}
                            <Button
                                type="submit"
                                className="w-full h-12 text-base font-semibold mt-6 transition-colors"
                                disabled={isSubmitting || checkingEmail || !captcha.ready}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Registrando...
                                    </>
                                ) : (
                                    'Crear Mi Cuenta'
                                )}
                            </Button>

                            {/* Enlace de Navegación */}
                            <p className="text-sm text-center text-muted-foreground pt-2">
                                ¿Ya tienes una cuenta?{' '}
                                <Link 
                                    to={getGovernedLoginPath()} 
                                    className="text-primary font-semibold hover:underline transition-colors"
                                >
                                    Inicia sesión aquí
                                </Link>
                            </p>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
