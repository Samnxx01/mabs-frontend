import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { useTurnstile } from '@/app/hooks/useTurnstile';
import { postRecuperacionSeguridadPasswordTodos } from '@/app/services/acceso/recuperarContrasenaService';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';

const schema = z.object({
    correo: z.string().email('Ingresa un correo electrónico válido'),
});

type FormData = z.infer<typeof schema>;

/**
 * Estado y acciones de la pantalla «Recuperar contraseña»: formulario, captcha, envío del enlace y
 * logo corporativo, que se vuelve a pedir cuando el admin lo cambia (el correo escrito no se toca).
 * @returns Formulario, captcha, banderas de envío, logo y acciones.
 */
export function useRecuperarContrasena() {
    const captcha = useTurnstile('password-recovery');
    const [enviado, setEnviado] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorApi, setErrorApi] = useState<string | null>(null);
    const [correoEnviado, setCorreoEnviado] = useState('');
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const versionLogo = useVersionContenidoPublico('logos-corporativos');

    useEffect(() => {
        let cancelado = false;
        (async () => {
            try {
                const logoRes = await fetchSplashLogo(false);
                const nextLogoUrl = resolveSplashLogoUrl(logoRes?.logo);
                if (!cancelado && nextLogoUrl) setLogoUrl(nextLogoUrl);
            } catch (error) {
                console.warn('No se pudo cargar el logo publico para recuperar contraseña:', error);
                // En una recarga fallida se conserva el logo que ya se ve.
                if (!cancelado && versionLogo === 0) setLogoUrl(null);
            }
        })();
        return () => { cancelado = true; };
    }, [versionLogo]);

    const form = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { correo: '' },
    });

    /** Solicita el enlace de recuperación para el correo escrito. */
    const onSubmit = async ({ correo }: FormData) => {
        if (!captcha.ready) { setErrorApi('Completa la verificación de seguridad.'); return; }
        setLoading(true);
        setErrorApi(null);
        try {
            await postRecuperacionSeguridadPasswordTodos(correo, captcha);
            setCorreoEnviado(correo);
            setEnviado(true);
        } catch (err: unknown) {
            // El backend devuelve { msg: '...' } en errores
            setErrorApi((err as { message?: string }).message || 'No pudimos enviar el correo. Intenta nuevamente.');
        } finally {
            captcha.reset();
            setLoading(false);
        }
    };

    /** Vuelve al formulario para pedir otro enlace. */
    const reintentar = () => { setEnviado(false); setErrorApi(null); };

    /** Quita el logo cuando la imagen no se puede cargar. */
    const descartarLogo = () => setLogoUrl(null);

    return { captcha, form, enviado, loading, errorApi, correoEnviado, logoUrl, onSubmit, reintentar, descartarLogo };
}
