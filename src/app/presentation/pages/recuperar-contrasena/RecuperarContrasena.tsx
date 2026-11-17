import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { useEffect, useState } from 'react';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiFetch } from '@/app/services/api';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';

const schema = z.object({
    correo: z.string().email('Ingresa un correo electrónico válido'),
});

type FormData = z.infer<typeof schema>;

export default function RecuperarContrasena() {
    const captcha = useTurnstile('password-recovery');
    const [enviado, setEnviado] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorApi, setErrorApi] = useState<string | null>(null);
    const [correoEnviado, setCorreoEnviado] = useState('');
    const [logoUrl, setLogoUrl] = useState<string | null>(null);

    useEffect(() => {
        let cancelado = false;
        (async () => {
            try {
                const logoRes = await fetchSplashLogo(false);
                const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
                if (!cancelado && nextLogoUrl) setLogoUrl(nextLogoUrl);
            } catch (error) {
                console.warn('No se pudo cargar el logo publico para recuperar contraseña:', error);
                if (!cancelado) setLogoUrl(null);
            }
        })();
        return () => { cancelado = true; };
    }, []);

    const form = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { correo: '' },
    });

    const onSubmit = async ({ correo }: FormData) => {
        if (!captcha.ready) { setErrorApi('Completa la verificación de seguridad.'); return; }
        setLoading(true);
        setErrorApi(null);
        try {
            await apiFetch('/api/recuperacion/seguridad/password/todos', {
                method: 'POST',
                body: { correo, turnstileToken: captcha.token },
            });
            setCorreoEnviado(correo);
            setEnviado(true);
        } catch (err: any) {
            // El backend devuelve { msg: '...' } en errores
            setErrorApi(err.message || 'No pudimos enviar el correo. Intenta nuevamente.');
        } finally {
            captcha.reset();
            setLoading(false);
        }
    };

    if (enviado) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="w-full max-w-sm text-center space-y-6">
                    <div className="flex justify-center">
                        <div className="w-16 h-16 rounded-full bg-secondary/20 flex items-center justify-center border border-secondary/40">
                            <CheckCircle2 className="w-8 h-8 text-secondary-foreground" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-xl font-semibold text-foreground">Revisa tu correo</h1>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            Enviamos un enlace de recuperación a{' '}
                            <span className="font-medium text-foreground">{correoEnviado}</span>.
                            El enlace expira en 15 minutos.
                        </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        ¿No llegó?{' '}
                        <button
                            onClick={() => { setEnviado(false); setErrorApi(null); }}
                            className="text-primary hover:underline font-medium"
                        >
                            Reenviar enlace
                        </button>
                    </p>
                    <Link
                        to={getGovernedLoginPath()}
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Volver al inicio de sesión
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <div className="w-full max-w-sm space-y-8">

                {/* Ícono + encabezado */}
                <div className="text-center space-y-3">
                    <div className="flex justify-center">
                        <div className="mb-4 p-4 rounded-full bg-primary/10 dark:bg-primary/20">
                            {logoUrl ? (
                                <ImagenDinamica
                                    src={logoUrl}
                                    alt="Logo"
                                    className="h-12 w-auto filter dark:brightness-110"
                                    onError={() => setLogoUrl(null)}
                                />
                            ) : (
                                <span className="inline-flex h-12 items-center text-sm text-muted-foreground italic">
                                    Sin logo
                                </span>
                            )}
                        </div>
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-foreground">Recuperar contraseña</h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Ingresa tu correo y te enviaremos un enlace seguro.
                        </p>
                    </div>
                </div>

                {/* Formulario */}
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

                        <FormField
                            control={form.control}
                            name="correo"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs font-medium text-foreground">
                                        Correo electrónico
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            type="email"
                                            placeholder="tu.correo@ejemplo.com"
                                            className="h-10 text-sm"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage className="text-xs" />
                                </FormItem>
                            )}
                        />

                        {/* Error del API */}
                        {captcha.widget}
                        {errorApi && (
                            <p className="text-xs text-destructive bg-destructive/5 border border-destructive/20 rounded-lg px-3 py-2">
                                {errorApi}
                            </p>
                        )}

                        <Button
                            type="submit"
                            className="w-full h-10 text-sm font-medium gap-2"
                            disabled={loading || !captcha.ready}
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
                        </Button>
                    </form>
                </Form>

                {/* Footer */}
                <div className="text-center">
                    <Link
                        to={getGovernedLoginPath()}
                        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Volver al inicio de sesión
                    </Link>
                </div>
            </div>
        </div>
    );
}
