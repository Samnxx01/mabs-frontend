import React, { useState } from 'react';
import { useCambiarContrasenaProvisional } from '@/app/hooks/acceso/useCambiarContrasenaProvisional';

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

/** Cambio obligatorio de la contraseña provisional; el envío vive en `useCambiarContrasenaProvisional`. */
export default function CambiarContrasenaProvisional(): React.ReactElement {
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
    const { form, isSubmitting, onValidSubmit, onFormInvalid, onMantenerPassword } = useCambiarContrasenaProvisional();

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