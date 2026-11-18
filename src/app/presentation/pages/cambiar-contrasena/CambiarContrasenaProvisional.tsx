import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { apiFetch } from '@/app/services/api';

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

// Lucide icons
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { getAuthToken } from '@/app/services/sesionService';

interface ChangePasswordFormData {
    password: string;
    confirmarPassword: string;
}

const changePasswordSchema = z.object({
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
    confirmarPassword: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
}).refine((data) => data.password === data.confirmarPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmarPassword"],
});

export default function CambiarContrasenaProvisional(): React.ReactElement {
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

    const form = useForm<ChangePasswordFormData>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            password: '',
            confirmarPassword: '',
        }
    });

    const onValidSubmit = async (data: ChangePasswordFormData): Promise<void> => {
        setIsSubmitting(true);

        try {
            const token = getAuthToken();
            if (!token) {
                throw new Error('No se encontró el token de autenticación');
            }

            const userJson = localStorage.getItem('user');
            if (!userJson) {
                throw new Error('No se encontró información del usuario');
            }

            const user = JSON.parse(userJson) as {
                correo?: string;
                provisional?: boolean;
                rol?: string;
                role?: string;
            };
            const rolUsuario = String(user.rol || user.role || '').trim().toUpperCase();
            const esInvitadoPipelineB = rolUsuario === 'INVITADO';
            const esProvisionalReferido = user.provisional === true && !esInvitadoPipelineB;

            const endpoint = esProvisionalReferido
                ? `/api/referido/enlaceVer/${token}`
                : '/api/terceros/cuenta-cliente/activar-password';

            const body = esProvisionalReferido
                ? { correo: user.correo, password: data.password }
                : { password: data.password };

            const response = await apiFetch(endpoint, {
                method: 'PATCH',
                body,
            });

            if (response) {
                toast.success('Contraseña actualizada exitosamente');

                const comisionesCreadas = Number(response?.comisiones?.created || 0);
                if (!esProvisionalReferido) {
                    if (comisionesCreadas > 0) {
                        toast.info(`Comisiones Pipeline B procesadas (${comisionesCreadas} registro(s)).`);
                    } else if (response?.comisiones?.processed > 0) {
                        toast.warning(
                            response?.comisiones?.detalle?.[0]?.msg
                            || 'La venta quedó registrada pero las comisiones Pipeline B no se materializaron. Usa Reencolar en el dashboard.',
                        );
                    }
                }

                setTimeout(() => {
                    navigate('/perfil');
                }, 1000);
            }
        } catch (error) {
            console.error('Error al cambiar contraseña:', error);
            const errorMessage = error instanceof Error ? error.message : 'Error al actualizar la contraseña';
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    /** Activa la cuenta conservando la contraseña actual: mismo flujo (provisional=false, Pipeline A y comisiones). */
    const onMantenerPassword = async (): Promise<void> => {
        setIsSubmitting(true);
        try {
            const response = await apiFetch('/api/terceros/cuenta-cliente/activar-password', {
                method: 'PATCH',
                body: { mantenerPassword: true },
            });
            if (response) {
                toast.success('Cuenta activada. Conservaste tu contraseña actual.');
                const creadas = Number(response?.comisiones?.created || 0);
                if (creadas > 0) toast.info(`Comisiones Pipeline B procesadas (${creadas} registro(s)).`);
                setTimeout(() => navigate('/perfil'), 1000);
            }
        } catch (error) {
            console.error('Error al activar la cuenta sin cambiar contraseña:', error);
            toast.error(error instanceof Error ? error.message : 'No se pudo activar la cuenta');
        } finally {
            setIsSubmitting(false);
        }
    };

    const onFormInvalid = (): void => {
        toast.warning('Por favor, completa todos los campos correctamente');
    };

    return (
        <div className="flex justify-center items-center min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-4 sm:p-6">
            <Card className="w-full max-w-md shadow-2xl border-border bg-card">
                <CardContent className="p-6 sm:p-8 flex flex-col items-center">
                    {/* Icono */}
                    <div className="mb-4 p-4 rounded-full bg-primary/10 dark:bg-primary/20">
                        <Lock className="h-16 w-16 text-primary" />
                    </div>

                    {/* Títulos */}
                    <h1 className="text-2xl font-semibold mb-1 text-center text-foreground">
                        Actualizar Contraseña
                    </h1>
                    <p className="text-sm text-muted-foreground mb-6 text-center">
                        Por seguridad, debes cambiar tu contraseña provisional
                    </p>

                    {/* Formulario */}
                    <Form {...form}>
                        <form
                            onSubmit={form.handleSubmit(onValidSubmit, onFormInvalid)}
                            className="space-y-4 w-full"
                        >
                            {/* Campo Nueva Contraseña */}
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-foreground">Nueva Contraseña</FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input
                                                    type={showPassword ? 'text' : 'password'}
                                                    placeholder="Mínimo 6 caracteres"
                                                    autoComplete="new-password"
                                                    className="bg-background border-input pr-11 focus:border-primary focus:ring-primary"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground hover:text-foreground" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
                                                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                            </button>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Campo Confirmar Contraseña */}
                            <FormField
                                control={form.control}
                                name="confirmarPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-foreground">Confirmar Contraseña</FormLabel>
                                        <div className="relative">
                                            <FormControl>
                                                <Input
                                                    type={showConfirmPassword ? 'text' : 'password'}
                                                    placeholder="Repite tu contraseña"
                                                    autoComplete="new-password"
                                                    className="bg-background border-input pr-11 focus:border-primary focus:ring-primary"
                                                    {...field}
                                                />
                                            </FormControl>
                                            <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground hover:text-foreground" aria-label={showConfirmPassword ? 'Ocultar confirmación de contraseña' : 'Mostrar confirmación de contraseña'} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword((v) => !v)}>
                                                {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                            </button>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {/* Botón de Actualizar */}
                            <Button
                                type="submit"
                                className="w-full h-12 text-base font-semibold transition-colors mt-6"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Actualizando...
                                    </>
                                ) : (
                                    'Actualizar Contraseña'
                                )}
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                className="w-full text-sm text-muted-foreground"
                                disabled={isSubmitting}
                                onClick={() => void onMantenerPassword()}
                            >
                                No cambiar contraseña
                            </Button>
                            <p className="text-center text-[11px] text-muted-foreground">
                                Activarás tu cuenta con la contraseña actual. Puedes cambiarla después desde tu perfil.
                            </p>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}