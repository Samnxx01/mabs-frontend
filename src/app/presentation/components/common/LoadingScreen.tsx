import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Silueta } from '@/app/presentation/components/common/Precarga';
import { useEffect, useState } from 'react';
import { obtenerBrandingPublico } from '@/app/services/brandingWidget';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { readCachedBranding } from '@/app/services/brandingCache';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { getAuthToken } from '@/app/services/sesionService';

const isPublicPath = (): boolean => {
    if (typeof window === 'undefined') return true;
    const pathname = window.location.pathname.toLowerCase();
    return !getAuthToken() || pathname.startsWith('/public/') || pathname === '/' || pathname.includes('/registro') || pathname.includes('/login');
};

export default function LoadingScreen(): React.ReactElement {
    const [backgroundUrl, setBackgroundUrl] = useState<string>('');
    const fondoListo = useImagenPrecargada(backgroundUrl);
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [logoFetchDone, setLogoFetchDone] = useState(false);
    const [logoImageError, setLogoImageError] = useState(false);
    const [publicMode] = useState<boolean>(() => isPublicPath());
    // La caché del branding evita que los textos parpadeen mientras llega la respuesta.
    const [textos, setTextos] = useState(() => readCachedBranding()?.widgets?.loadingBackground);
    const [perfil, setPerfil] = useState<{ razon_social?: string; titulo?: string } | null>(null);

    useEffect(() => {
        const cargarRecursos = async (): Promise<void> => {
            try {
                const tieneTokenSesion =
                    typeof window !== 'undefined' && Boolean(String(getAuthToken() || '').trim());

                // Aparte: el perfil solo es respaldo de los textos y no debe retrasar el logo.
                void fetchPerfilCorporativoPublico()
                    .then((respuesta) => setPerfil(respuesta?.perfil ?? null))
                    .catch(() => setPerfil(null));

                const [brandingResult, logoBox] = await Promise.allSettled([
                    obtenerBrandingPublico(),
                    fetchSplashLogo(tieneTokenSesion),
                ]);

                if (brandingResult.status === 'fulfilled') {
                    const branding = brandingResult.value;
                    const loadingBackground = branding?.widgets?.loadingBackground;
                    const nextBackgroundUrl = normalizeImageRenderUrl(loadingBackground?.imageUrl);
                    setBackgroundUrl(loadingBackground?.enabled !== false ? nextBackgroundUrl : '');
                    setTextos(loadingBackground);
                } else {
                    setBackgroundUrl('');
                }

                if (logoBox.status === 'fulfilled' && logoBox.value) {
                    setLogoUrl(resolveSplashLogoUrl(logoBox.value.logo));
                } else {
                    setLogoUrl(null);
                }
            } finally {
                setLogoFetchDone(true);
            }
        };

        void cargarRecursos();
    }, []);

    // Sin textos fijos: lo parametrizado en Paleta y fondos, o el perfil corporativo.
    const titulo = textos?.title?.trim() || perfil?.razon_social?.trim() || '';
    const mensaje = (publicMode ? textos?.publicMessage : textos?.privateMessage)?.trim()
        || perfil?.titulo?.trim() || '';

    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className="fixed inset-0 z-[1301] flex items-center justify-center overflow-hidden bg-background bg-cover bg-center px-5 text-center"
            style={{
                backgroundImage: fondoListo
                    ? `linear-gradient(135deg, hsl(var(--background) / .88), hsl(var(--background) / .70)), url("${fondoListo}")`
                    : undefined
            }}
        >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,hsl(var(--primary)/0.18),transparent_45%)]" />

            <div className="relative z-10 flex w-full max-w-sm animate-in flex-col items-center gap-7 fade-in zoom-in-95 duration-500">
                <div className="relative flex h-40 w-40 items-center justify-center">
                    <div className="absolute inset-2 animate-pulse rounded-full bg-primary/20 blur-2xl motion-reduce:animate-none" />
                    <div className="absolute inset-0 rounded-full border-[3px] border-primary/15" />
                    <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-transparent border-t-primary motion-reduce:animate-none" />
                    <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-card shadow-xl shadow-primary/20 ring-1 ring-border">
                        {logoFetchDone && logoUrl && !logoImageError ? (
                            <ImagenDinamica
                                src={logoUrl}
                                alt="Logo corporativo"
                                className="h-24 w-24 object-contain drop-shadow-sm"
                                onError={() => setLogoImageError(true)}
                            />
                        ) : (
                            <Silueta className="h-14 w-20" />
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    {titulo && <h1 className="text-xl font-semibold text-foreground md:text-2xl">{titulo}</h1>}
                    {mensaje && <p className="text-sm text-muted-foreground">{mensaje}</p>}
                </div>

                <div className="flex items-center gap-2" aria-hidden="true">
                    {['[animation-delay:-0.3s]', '[animation-delay:-0.15s]', ''].map((retraso) => (
                        <span key={retraso} className={`h-2.5 w-2.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none ${retraso}`} />
                    ))}
                </div>
            </div>
        </div>
    );
}
