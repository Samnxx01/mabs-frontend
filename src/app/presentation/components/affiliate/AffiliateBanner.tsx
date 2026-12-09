import { Silueta } from '@/app/presentation/components/common/Precarga';
import { bannerEstabaVacio, recordarBannerVacio } from '@/app/utils/espacioBanner';
import Precarga from '@/app/presentation/components/common/Precarga';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { useEffect, useState } from "react";
import { useContenidoPublicoEnVivo } from "@/app/realtime/contenidoPublicoRealtime";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Loader2 } from "lucide-react";

import type { AffiliateBannerProps } from '@/types/components';
import { resolvePublicAttributionContext } from "@/app/services/publicAttributionParams";
import { resolverAccesoUnirmePipelineA } from "@/app/services/referralAttributionService";
import {
    getPublicidadImageUrls,
    obtenerPublicidadesActivas,
    obtenerTiposPublicidad,
    type PublicidadModal,
} from "@/app/services/contenidoDestacadoService";
import { sanitizeRichText, richTextToPlain } from "@/app/utils/sanitizeRichText";

/** Contenido del banner administrado desde el panel de Publicidad. */
interface BannerContenido {
    publicidadId?: string;
    badge: string;
    tituloHtml: string;
    descripcionHtml: string;
    ctaText: string;
    /** Ruta parametrizada del CTA; el token de Pipeline A se conserva igual. */
    ctaLink: string;
    imagen: string;
}

/** Textos e imagen que se usan cuando la consulta termina sin publicidad administrada. */
export interface BannerRespaldo {
    badge: string;
    titulo: string;
    descripcion: string;
    ctaText: string;
    imagen: string;
}

/** Compara rutas ignorando barra final, para validar el destino parametrizado. */
const mismaRuta = (a: string, b: string): boolean => {
    const norm = (valor: string) => String(valor || '').split('?')[0].replace(/\/+$/, '') || '/';
    return norm(a) === norm(b);
};

export default function AffiliateBanner({
    title,
    description,
    ctaText,
    onCtaClick,
    previewPath,
    rutaRespaldo,
    respaldo,
}: AffiliateBannerProps & { previewPath?: string; rutaRespaldo?: string; respaldo?: BannerRespaldo } = {}): React.ReactElement | null {
    const navigate = useNavigate();
    const location = useLocation();
    // `previewPath` permite al admin previsualizar la ruta del home sin salir de su pantalla.
    const rutaConsulta = previewPath || location.pathname;
    // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
    const [versionContenido, setVersionContenido] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));
    const [searchParams] = useSearchParams();
    const [loading, setLoading] = useState(false);
    const [contenido, setContenido] = useState<BannerContenido | null>(null);
    const [imagenFallida, setImagenFallida] = useState(false);
    const [rutaResuelta, setRutaResuelta] = useState<string | null>(null);

    // Todo el contenido proviene del registro de Publicidad de tipo BANNER
    // asociado a esta ruta: no hay textos ni imagen por defecto en el código.
    useEffect(() => {
        let activo = true;

        const cargar = async (): Promise<void> => {
            try {
                const tipos = await obtenerTiposPublicidad();
                const esBanner = (codigo?: string): boolean =>
                    tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render === 'BANNER'
                    || codigo === 'BANNER';

                const consultar = (ruta: string, comoVisitante: boolean) => obtenerPublicidadesActivas({
                    path: ruta,
                    seccionPath: ruta,
                    comoVisitante,
                });

                const elegir = (lista: PublicidadModal[]): PublicidadModal | null =>
                    lista.find((item) => item.estado && esBanner(item.presentacion)) || null;

                const buscar = async (ruta: string): Promise<PublicidadModal | null> =>
                    elegir(await consultar(ruta, false)) || elegir(await consultar(ruta, true));

                // El banner propio de la ruta tiene prioridad; sin él se usa el de la ruta de respaldo.
                let publicidad = await buscar(rutaConsulta);
                if (!publicidad && rutaRespaldo) publicidad = await buscar(rutaRespaldo);
                if (!activo) return;

                recordarBannerVacio(`afiliados:${rutaConsulta}`, !publicidad);
                setRutaResuelta(rutaConsulta);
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
                setRutaResuelta(rutaConsulta);
            }
        };

        void cargar();

        return () => {
            activo = false;
        };
    }, [rutaConsulta, rutaRespaldo, versionContenido]);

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
    // El respaldo entra solo con la consulta ya resuelta, para no mostrarlo y reemplazarlo enseguida.
    const porDefecto = !contenido && rutaResuelta === rutaConsulta ? respaldo : undefined;
    const titulo = porDefecto?.titulo || title;
    const descripcion = porDefecto?.descripcion || description;
    const tituloHtml = contenido?.tituloHtml || (titulo ? sanitizeRichText(titulo) : '');
    const descripcionHtml = contenido?.descripcionHtml || (descripcion ? sanitizeRichText(descripcion) : '');
    const textoBoton = contenido?.ctaText || porDefecto?.ctaText || ctaText || '';
    const imagen = contenido?.imagen || porDefecto?.imagen || '';
    const badge = contenido?.badge || porDefecto?.badge || '';

    // Sin contenido administrado el banner no se muestra: nada queda quemado.
    if (!richTextToPlain(tituloHtml) && !richTextToPlain(descripcionHtml)) {
        if (rutaResuelta === rutaConsulta || (!respaldo && bannerEstabaVacio(`afiliados:${rutaConsulta}`))) return null;
        // Mientras se consulta se reserva el espacio para que lo de abajo no salte.
        return (
            <div className="bg-background py-12 md:py-24" aria-busy="true">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Silueta className="h-[560px] w-full !rounded-xl md:h-[420px]" />
                </div>
            </div>
        );
    }

    const hayImagen = Boolean(imagen) && !imagenFallida;

    return (
        <div className="bg-background py-12 md:py-24">
            <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div
                    className={`grid grid-cols-1 items-center gap-8 overflow-hidden rounded-xl bg-card shadow-2xl dark:bg-card md:gap-12 ${hayImagen ? 'md:grid-cols-2' : ''}`}
                >
                    {hayImagen ? (
                        <div className="order-1 h-[250px] w-full min-h-[250px] bg-muted/50 sm:h-[350px] md:h-full md:min-h-[450px]">
                            <ImagenDinamica
                                src={imagen}
                                alt={richTextToPlain(tituloHtml)}
                                className="h-full w-full object-cover"
                                onError={() => setImagenFallida(true)}
                            />
                        </div>
                    ) : null}

                    <div className="order-2 space-y-4 p-6 text-center md:p-12 md:text-left">
                        {badge ? (
                            <Badge
                                className="mb-2 border-primary/20 bg-primary/20 font-semibold text-primary transition-colors hover:bg-primary/30"
                                variant="outline"
                            >
                                {badge}
                            </Badge>
                        ) : null}

                        {tituloHtml ? (
                            <h2
                                className="text-2xl font-extrabold leading-tight text-foreground dark:text-foreground sm:text-3xl md:text-4xl"
                                dangerouslySetInnerHTML={{ __html: sanitizeRichText(tituloHtml) }}
                            />
                        ) : null}

                        {descripcionHtml ? (
                            <div
                                className="mx-auto max-w-xl pb-4 text-sm text-muted-foreground dark:text-muted-foreground sm:text-base md:mx-0"
                                dangerouslySetInnerHTML={{ __html: sanitizeRichText(descripcionHtml) }}
                            />
                        ) : null}

                        {textoBoton ? (
                            <Button
                                id="btn-cta-banner-afiliados"
                                onClick={() => void handleCtaClick()}
                                disabled={loading}
                                className="h-auto rounded-lg px-6 py-3 text-base font-semibold"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        <Precarga variante="linea" mensaje="Validando enlace" />
                                    </>
                                ) : (
                                    <>
                                        {textoBoton}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </>
                                )}
                            </Button>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}
