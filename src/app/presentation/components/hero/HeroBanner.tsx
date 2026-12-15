import { useHeroBanner } from '@/app/hooks/contenido-publico/useHeroBanner';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroBannerProps } from '@/types/components';



/**
 * Cada contenido activo aporta sus imágenes al carrusel: una diapositiva por
 * imagen (hasta 4), con imagen completa y boton opcional parametrizado.
 */

export default function HeroBanner({
    onCtaClick,
    previewPath,
}: HeroBannerProps & { previewPath?: string } = {}): React.ReactElement | null {
    const { activeSlide, setActiveSlide, slides, nextSlide, prevSlide, handleCtaClick } = useHeroBanner({ onCtaClick, previewPath });
    // Sin contenidos activos el carrusel no se muestra.
    if (!slides.length) return null;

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

                <div className="mt-4 flex justify-center gap-2 sm:mt-6">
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
