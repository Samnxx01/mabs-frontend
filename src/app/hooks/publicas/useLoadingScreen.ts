import { useImagenPrecargada } from "@/app/hooks/useImagenPrecargada";
import { useEffect, useState } from "react";
import { obtenerBrandingPublico } from "@/app/services/brandingWidget";
import { fetchSplashLogo, peekSplashLogoUrl, resolveSplashLogoUrl } from "@/app/services/splashLogoService";
import { normalizeImageRenderUrl } from "@/app/utils/normalizeImageRenderUrl";
import { getAuthToken } from "@/app/services/sesionService";
import { esRutaPublica, imagenFondoCarga, textosPantallaCarga } from "@/app/utils/pantallaCarga";

/** Estado y efectos de LoadingScreen. */
const haySesion = (): boolean => Boolean(String(getAuthToken() || '').trim());

const isPublicPath = (): boolean => {
    if (typeof window === 'undefined') return true;
    return esRutaPublica(window.location.pathname, Boolean(getAuthToken()));
};

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useLoadingScreen() {
    const [backgroundUrl, setBackgroundUrl] = useState<string>('');
    const fondoListo = useImagenPrecargada(backgroundUrl);
    const [logoUrl, setLogoUrl] = useState<string | null>(() => peekSplashLogoUrl(haySesion()));
    const [logoImageError, setLogoImageError] = useState(false);
    const [publicMode] = useState<boolean>(() => isPublicPath());

    // Cada recurso se aplica en cuanto llega: el logo no espera a la identidad visual, ni al revés.
    useEffect(() => {
        void obtenerBrandingPublico()
            .then((branding) => {
                const fondo = branding?.widgets?.loadingBackground;
                setBackgroundUrl(fondo?.enabled !== false ? normalizeImageRenderUrl(fondo?.imageUrl) : '');
            })
            .catch(() => setBackgroundUrl(''));

        void fetchSplashLogo(haySesion())
            .then((respuesta) => setLogoUrl(respuesta ? resolveSplashLogoUrl(respuesta.logo) : null))
            .catch(() => setLogoUrl(null));
    }, []);

    return {
        imagenFondo: imagenFondoCarga(fondoListo),
        mostrarVelo: Boolean(backgroundUrl),
        logoSrc: logoUrl && !logoImageError ? logoUrl : null,
        onLogoError: (): void => setLogoImageError(true),
        ...textosPantallaCarga(publicMode),
    };
}

export { isPublicPath };
