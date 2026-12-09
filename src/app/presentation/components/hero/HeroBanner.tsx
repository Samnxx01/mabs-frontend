import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Silueta } from '@/app/presentation/components/common/Precarga';
import { bannerEstabaVacio, recordarBannerVacio, recordarImagenBanner } from '@/app/utils/espacioBanner';
import React, { useState, useEffect } from "react";
import { useContenidoPublicoEnVivo } from "@/app/realtime/contenidoPublicoRealtime";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroBannerProps } from '@/types/components';
import {
    getPublicidadImageUrls,
    getDiapositivaImageUrl,
    obtenerPublicidadesActivas,
    type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { richTextToPlain } from '@/app/utils/sanitizeRichText';

interface Slide {
    id: string;
    /** Texto alternativo accesible; no se muestra sobre la imagen. */
    titlePlain: string;
    image: string;
    ajusteImagen: 'COVER' | 'CONTAIN';
    cta: string;
    ctaLink: string;
}

/**
 * Cada contenido activo aporta sus imágenes al carrusel: una diapositiva por
 * imagen (hasta 4), con imagen completa y boton opcional parametrizado.
 */
const toSlides = (publicidad: PublicidadModal, index: number): Slide[] => {
    const base = {
        ajusteImagen: publicidad.ajusteImagen === 'CONTAIN' ? 'CONTAIN' as const : 'COVER' as const,
        titlePlain: richTextToPlain(publicidad.tittle),
        cta: richTextToPlain(publicidad.buttonText),
        ctaLink: String(publicidad.buttonLink || '').trim(),
    };
    const baseId = String(publicidad.iud || publicidad._id || index);
    // Diapositivas parametrizadas: cada una trae su propio contenido.
    const diapositivas = (publicidad.diapositivas || [])
        .slice()
        .sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0));
    if (diapositivas.length) {
        return diapositivas.map((diapo, posicion) => ({
            id: `${baseId}-d${posicion}`,
            ajusteImagen: base.ajusteImagen,
            titlePlain: richTextToPlain(diapo.tittle) || base.titlePlain,
            cta: richTextToPlain(diapo.buttonText),
            // Cada diapositiva conserva su propio destino, sin heredar el del registro.
            ctaLink: String(diapo.buttonLink || '').trim(),
            image: getDiapositivaImageUrl(diapo) || '',
        }));
    }
    // Sin diapositivas: cada imagen de la galería es una diapositiva.
    const imagenes = getPublicidadImageUrls(publicidad);
    if (!imagenes.length) return [{ ...base, id: baseId, image: '' }];

    return imagenes.map((image, posicion) => ({
        ...base,
        id: `${baseId}-${posicion}`,
        image,
    }));
};

export default function HeroBanner({
    onCtaClick,
    previewPath,
}: HeroBannerProps & { previewPath?: string } = {}): React.ReactElement | null {
    const [activeSlide, setActiveSlide] = useState<number>(0);
    const [slides, setSlides] = useState<Slide[]>([]);
    // Ruta cuya consulta ya terminó: mientras no coincida con la actual se reserva el espacio del carrusel.
    const [rutaResuelta, setRutaResuelta] = useState<string | null>(null);
    const navigate = useNavigate();
    const location = useLocation();
    // `previewPath` permite al admin previsualizar la ruta del home sin salir de su pantalla.
    const rutaConsulta = previewPath || location.pathname;
    // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
    const [versionContenido, setVersionContenido] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));

    // Las diapositivas son los contenidos activos con presentacion CARRUSEL
    // asociados a esta ruta: nada va quemado en el componente.
    useEffect(() => {
        let activo = true;

        const cargarSlides = async (): Promise<void> => {
            const consultar = (comoVisitante: boolean, conRuta: boolean) => obtenerPublicidadesActivas({
                path: rutaConsulta,
                // Sin `seccionPath` se resuelven los carruseles que no tienen
                // ruta asignada; al ser de tipo CARRUSEL su lugar es este banner.
                ...(conRuta ? { seccionPath: rutaConsulta } : {}),
                presentacion: 'CARRUSEL',
                comoVisitante,
            });

            // El carrusel propio de la ruta tiene prioridad sobre el que no tiene ruta; se piden a la vez para
            // no sumar dos esperas cuando la ruta no tiene uno propio.
            const intentar = async (comoVisitante: boolean): Promise<PublicidadModal[]> => {
                const sinRuta = consultar(comoVisitante, false);
                sinRuta.catch(() => { /* solo importa si la ruta no tiene carrusel propio */ });
                const porRuta = await consultar(comoVisitante, true);
                return porRuta.length ? porRuta : sinRuta;
            };

            let publicidades: PublicidadModal[] = [];
            let fallo = false;
            try {
                publicidades = await intentar(false);
            } catch (error) {
                console.error('No se pudo cargar el carrusel con la sesion activa:', error);
            }

            if (!publicidades.length) {
                try {
                    publicidades = await intentar(true);
                } catch (error) {
                    fallo = true;
                    console.error('No se pudo cargar el carrusel:', error);
                }
            }

            if (!activo) return;
            const nuevas = publicidades.flatMap(toSlides).filter((slide) => Boolean(slide.image));
            if (!fallo) {
                recordarBannerVacio(rutaConsulta, !nuevas.length);
                recordarImagenBanner(rutaConsulta, nuevas[0]?.image || '');
            }
            setSlides(nuevas);
            setRutaResuelta(rutaConsulta);
            setActiveSlide(0);
        };

        void cargarSlides();

        return () => {
            activo = false;
        };
    }, [rutaConsulta, versionContenido]);

    const nextSlide = (): void => {
        setActiveSlide((prev) => (slides.length ? (prev + 1) % slides.length : 0));
    };

    const prevSlide = (): void => {
        setActiveSlide((prev) => (slides.length ? (prev - 1 + slides.length) % slides.length : 0));
    };

    const handleCtaClick = (slide: Slide): void => {
        if (slide.ctaLink) {
            if (/^https?:\/\//i.test(slide.ctaLink)) {
                window.location.assign(slide.ctaLink);
                return;
            }
            navigate(slide.ctaLink);
            return;
        }

        if (onCtaClick) onCtaClick();
    };

    useEffect(() => {
        if (slides.length < 2) return;
        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [activeSlide, slides.length]);

    // Sin contenidos activos el carrusel no se muestra. Mientras se consulta se reserva su mismo espacio
    // (imagen y fila de puntos) para que la página no salte al llegar la respuesta.
    if (!slides.length) {
        if (rutaResuelta === rutaConsulta || bannerEstabaVacio(rutaConsulta)) return null;
        return (
            <div className="relative w-full overflow-hidden bg-background py-4 md:py-8" aria-busy="true">
                <div className="relative mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-8">
                    <Silueta className="aspect-[152/65] w-full" />
                    <div className="mt-4 h-4 sm:mt-6" />
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-full overflow-hidden bg-background py-4 md:py-8">
            <div className="relative mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-8">
                <div className="relative aspect-[152/65] w-full overflow-hidden rounded-lg bg-card" aria-roledescription="carrusel" aria-label="Promociones">
                    <div
                        className="flex h-full w-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
                        style={{ transform: `translateX(-${activeSlide * 100}%)` }}
                    >
                        {slides.map((slide, index) => {
                            const image = (
                                <ImagenDinamica
                                    src={slide.image}
                                    alt={slide.titlePlain || 'Banner promocional'}
                                    width={1216}
                                    height={520}
                                    loading={index === 0 ? 'eager' : 'lazy'}
                                    fetchPriority={index === 0 ? 'high' : 'auto'}
                                    className={`block h-full w-full object-center ${slide.ajusteImagen === 'CONTAIN' ? 'object-contain' : 'object-cover'}`}
                                />
                            );
                            return (
                                <div key={slide.id} className="relative h-full w-full shrink-0" aria-hidden={index !== activeSlide}>
                                    {image}
                                    {slide.cta ? (
                                        <Button
                                            type="button"
                                            onClick={() => handleCtaClick(slide)}
                                            tabIndex={index === activeSlide ? 0 : -1}
                                            className="absolute bottom-4 left-4 z-10 max-w-[calc(100%-2rem)] whitespace-normal rounded-full px-5 py-2 text-sm font-semibold shadow-lg sm:bottom-8 sm:left-8 sm:px-8 sm:text-base"
                                        >
                                            {slide.cta}
                                        </Button>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>

                    {slides.length > 1 ? (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 bg-background/70 hover:bg-background/90 sm:left-4"
                                onClick={prevSlide}
                                aria-label="Anterior"
                            >
                                <ChevronLeft className="h-6 w-6" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 bg-background/70 hover:bg-background/90 sm:right-4"
                                onClick={nextSlide}
                                aria-label="Siguiente"
                            >
                                <ChevronRight className="h-6 w-6" />
                            </Button>
                        </>
                    ) : null}
                </div>

                <div className="mt-4 flex h-4 items-center justify-center gap-2 sm:mt-6">
                    {(slides.length > 1 ? slides : []).map((_, index) => (
                        <button
                            type="button"
                            aria-label={`Ir a la diapositiva ${index + 1}`}
                            aria-current={index === activeSlide ? 'true' : undefined}
                            key={index}
                            onClick={() => setActiveSlide(index)}
                            className={`w-3 h-3 rounded-full cursor-pointer transition-all duration-300 ease-in-out ${index === activeSlide ? "bg-primary w-4 h-4" : "bg-muted-foreground/30"}
                                hover:scale-125`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
