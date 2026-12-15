/** Coordina solicitud de recuperacion, captcha y logo publico sin JSX. */
import { useEffect, useState } from 'react';
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { postRecuperacionSeguridadPasswordTodos } from '@/app/services/acceso/recuperarContrasenaService';
import { schema, type FormData } from '@/app/types/acceso/recuperarContrasenaFormulario';

/** Conserva envio, reinicio de captcha y manejo de errores del formulario original. */
export function useRecuperarContrasena() {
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
            await postRecuperacionSeguridadPasswordTodos(correo, captcha);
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

    return { captcha, enviado, setEnviado, loading, errorApi, setErrorApi, correoEnviado, logoUrl, setLogoUrl, form, onSubmit };
}
