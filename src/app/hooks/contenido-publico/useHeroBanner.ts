/** Modelo de HeroBanner: estado, efectos y acciones extraidos sin alterar el flujo. */
import { useState, useEffect } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useLocation, useNavigate } from 'react-router-dom';
import { obtenerPublicidadesActivas, type PublicidadModal } from '@/app/services/contenidoDestacadoService';
import { toSlides } from '@/app/services/contenido-publico/contenidoPublicoVista';
import type { Slide } from '@/app/types/contenido-publico/contenidoPublico';
import type { HeroBannerProps } from '@/types/components';

export function useHeroBanner({
    onCtaClick,
    previewPath,
}: HeroBannerProps & { previewPath?: string } = {}) {
    const [activeSlide, setActiveSlide] = useState<number>(0);
    const [slides, setSlides] = useState<Slide[]>([]);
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

            // Primero el carrusel propio de la ruta; si no hay, el que no tiene ruta.
            const intentar = async (comoVisitante: boolean): Promise<PublicidadModal[]> => {
                const porRuta = await consultar(comoVisitante, true);
                return porRuta.length ? porRuta : consultar(comoVisitante, false);
            };

            let publicidades: PublicidadModal[] = [];
            try {
                publicidades = await intentar(false);
            } catch (error) {
                console.error('No se pudo cargar el carrusel con la sesion activa:', error);
            }

            if (!publicidades.length) {
                try {
                    publicidades = await intentar(true);
                } catch (error) {
                    console.error('No se pudo cargar el carrusel:', error);
                }
            }

            if (!activo) return;
            setSlides(publicidades.flatMap(toSlides).filter((slide) => Boolean(slide.image)));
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


    return { activeSlide, setActiveSlide, slides, nextSlide, prevSlide, handleCtaClick };
}
