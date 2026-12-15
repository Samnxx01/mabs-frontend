/** Modelo de AffiliateBanner: estado, efectos y acciones extraidos sin alterar el flujo. */
import { useState, useEffect } from 'react';
import { useUbicarBoton } from '@/app/hooks/contenido-publico/useUbicarBoton';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import { resolverAccesoUnirmePipelineA } from '@/app/services/referralAttributionService';
import { getPublicidadImageUrls, obtenerPublicidadesActivas, obtenerTiposPublicidad, type PublicidadModal } from '@/app/services/contenidoDestacadoService';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';
import { mismaRuta } from '@/app/services/contenido-publico/contenidoPublicoVista';
import type { AffiliateBannerProps } from '@/types/components';
import type { BannerContenido, BannerFijo } from '@/app/types/contenido-publico/contenidoPublico';

export function useAffiliateBanner({
    title,
    description,
    ctaText,
    onCtaClick,
    previewPath,
    contenidoFijo,
    onUbicarBoton,
}: AffiliateBannerProps & {
    previewPath?: string;
    contenidoFijo?: BannerFijo;
    /** Solo en la vista previa del admin: habilita acomodar el botón arrastrándolo. */
    onUbicarBoton?: (x: number, y: number) => void;
} = {}) {
    const navigate = useNavigate();
    const location = useLocation();
    // `previewPath` permite al admin previsualizar la ruta del home sin salir de su pantalla.
    const rutaConsulta = previewPath || location.pathname;
    // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
    const [versionContenido, setVersionContenido] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));
    const [searchParams] = useSearchParams();
    const [loading, setLoading] = useState(false);
    const [publicidadBanner, setContenido] = useState<BannerContenido | null>(null);
    const [imagenFallida, setImagenFallida] = useState(false);
    const usaContenidoFijo = Boolean(contenidoFijo);
    const arrastreBoton = useUbicarBoton(onUbicarBoton);
    const contenido: BannerContenido | null = contenidoFijo ? {
        badge: contenidoFijo.badge.trim(),
        tituloHtml: sanitizeRichText(contenidoFijo.titulo),
        descripcionHtml: sanitizeRichText(contenidoFijo.descripcion),
        ctaText: contenidoFijo.textoBoton.trim(),
        ctaLink: '',
        imagen: contenidoFijo.imagen.trim(),
    } : publicidadBanner;

    // Sin `contenidoFijo`, todo proviene del registro de Publicidad de tipo BANNER
    // asociado a esta ruta: no hay textos ni imagen por defecto en el código.
    useEffect(() => {
        if (usaContenidoFijo) return undefined;
        let activo = true;

        const cargar = async (): Promise<void> => {
            try {
                const tipos = await obtenerTiposPublicidad();
                const esBanner = (codigo?: string): boolean =>
                    tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render === 'BANNER'
                    || codigo === 'BANNER';

                const consultar = (comoVisitante: boolean) => obtenerPublicidadesActivas({
                    path: rutaConsulta,
                    seccionPath: rutaConsulta,
                    comoVisitante,
                });

                const elegir = (lista: PublicidadModal[]): PublicidadModal | null =>
                    lista.find((item) => item.estado && esBanner(item.presentacion)) || null;

                let publicidad = elegir(await consultar(false));
                if (!publicidad) publicidad = elegir(await consultar(true));
                if (!activo) return;

                setContenido(publicidad ? {
                    publicidadId: String(publicidad.iud || publicidad._id || ''),
                    badge: String(publicidad.subtittle || '').trim(),
                    tituloHtml: sanitizeRichText(publicidad.tittle),
                    descripcionHtml: sanitizeRichText(publicidad.body),
                    ctaText: richTextToPlain(publicidad.buttonText),
                    ctaLink: String(publicidad.buttonLink || '').trim(),
                    imagen: getPublicidadImageUrls(publicidad)[0] || '',
                } : null);
            } catch (error) {
                if (!activo) return;
                console.error('No se pudo cargar el banner de afiliados:', error);
                setContenido(null);
            }
        };

        void cargar();

        return () => {
            activo = false;
        };
    }, [rutaConsulta, versionContenido, usaContenidoFijo]);

    const handleCtaClick = async (): Promise<void> => {
        if (onCtaClick) {
            onCtaClick();
            return;
        }

        const ctx = resolvePublicAttributionContext(
            searchParams.toString() ? `?${searchParams.toString()}` : getNavigationSearch(),
        );

        setLoading(true);
        const alertaEnCurso = toast.loading('Validando tu enlace de invitacion…');

        try {
            // El checkout siempre exige token de Pipeline A: se reutiliza el de la
            // invitación o se genera contra el patrocinador raíz. El destino base
            // sale de Gobernanza → Redirects del modulo.
            const acceso = await resolverAccesoUnirmePipelineA(ctx, contenido?.publicidadId);

            if (!acceso.ok || !acceso.path) {
                toast.update(alertaEnCurso, {
                    render: 'No fue posible iniciar tu registro al programa. Intenta de nuevo en unos minutos.',
                    type: 'error',
                    isLoading: false,
                    autoClose: 6000,
                });
                return;
            }

            // La ruta puede parametrizarse desde el panel, pero el token generado
            // manda: si el destino configurado no coincide con el que habilita el
            // token, se navega al resuelto para no romper la atribución.
            const destinoParametrizado = contenido?.ctaLink || '';
            if (destinoParametrizado && !mismaRuta(destinoParametrizado, acceso.path)) {
                console.warn(
                    `[AffiliateBanner] El destino parametrizado (${destinoParametrizado}) no coincide con la ruta que habilita el token (${acceso.path}). Se usa la ruta con token.`,
                );
            }

            // Se conserva el query del acceso (token de Pipeline A) sobre la ruta final.
            const [rutaResuelta, queryResuelto = ''] = acceso.path.split('?');
            const rutaFinal = destinoParametrizado && mismaRuta(destinoParametrizado, acceso.path)
                ? destinoParametrizado.split('?')[0]
                : rutaResuelta;

            toast.update(alertaEnCurso, {
                render: 'Enlace validado. Te llevamos al registro del programa.',
                type: 'success',
                isLoading: false,
                autoClose: 3000,
            });

            navigate(queryResuelto ? `${rutaFinal}?${queryResuelto}` : rutaFinal);
        } catch (error: any) {
            // Falla de red o del servicio de atribución: la transacción no se completó.
            console.error('[AffiliateBanner] Error al resolver el acceso al programa:', error);
            toast.update(alertaEnCurso, {
                render: error?.message || 'Ocurrio un error al procesar tu registro. Intenta de nuevo.',
                type: 'error',
                isLoading: false,
                autoClose: 6000,
            });
        } finally {
            setLoading(false);
        }
    };

    // Las props siguen permitiendo un override puntual desde quien lo monte.
    const tituloHtml = contenido?.tituloHtml || (title ? sanitizeRichText(title) : '');
    const descripcionHtml = contenido?.descripcionHtml || (description ? sanitizeRichText(description) : '');
    const textoBoton = contenido?.ctaText || ctaText || '';
    const imagen = contenido?.imagen || '';


    const hayImagen = Boolean(imagen) && !imagenFallida;


    return { loading, setImagenFallida, arrastreBoton, contenido, handleCtaClick, tituloHtml, descripcionHtml, textoBoton, imagen, hayImagen };
}
