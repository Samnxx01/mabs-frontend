import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { bannerEstabaVacio, recordarBannerVacio, recordarImagenBanner } from '@/app/utils/espacioBanner';
import { consultarDiapositivasCarrusel, type DiapositivaCarrusel } from '@/app/services/heroBannerService';

/** Cada cuánto avanza el carrusel solo. */
const INTERVALO_ROTACION_MS = 5000;

/**
 * Carga y rotación del carrusel de la ruta actual.
 * @param previewPath Permite al admin previsualizar la ruta del home sin salir de su pantalla.
 * @param onCtaClick Acción del botón cuando la diapositiva no tiene destino.
 * @returns Diapositivas, posición activa, controles y `ocultar`/`reservar` mientras no hay contenido.
 */
export function useHeroBanner(previewPath?: string, onCtaClick?: () => void) {
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [slides, setSlides] = useState<DiapositivaCarrusel[]>([]);
  // Ruta cuya consulta ya terminó: mientras no coincida con la actual se reserva el espacio del carrusel.
  const [rutaResuelta, setRutaResuelta] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const rutaConsulta = previewPath || location.pathname;
  // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
  const [versionContenido, setVersionContenido] = useState(0);
  useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));

  // Las diapositivas son los contenidos activos con presentacion CARRUSEL
  // asociados a esta ruta: nada va quemado en el componente.
  useEffect(() => {
    let activo = true;

    void consultarDiapositivasCarrusel(rutaConsulta).then(({ diapositivas, fallo }) => {
      if (!activo) return;
      if (!fallo) {
        recordarBannerVacio(rutaConsulta, !diapositivas.length);
        recordarImagenBanner(rutaConsulta, diapositivas[0]?.image || '');
      }
      setSlides(diapositivas);
      setRutaResuelta(rutaConsulta);
      setActiveSlide(0);
    });

    return () => {
      activo = false;
    };
  }, [rutaConsulta, versionContenido]);

  const nextSlide = useCallback((): void => {
    setActiveSlide((prev) => (slides.length ? (prev + 1) % slides.length : 0));
  }, [slides.length]);

  const prevSlide = (): void => {
    setActiveSlide((prev) => (slides.length ? (prev - 1 + slides.length) % slides.length : 0));
  };

  /** Abre el destino de la diapositiva (externo o interno) o la acción recibida. */
  const handleCtaClick = (slide: DiapositivaCarrusel): void => {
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
    const interval = setInterval(nextSlide, INTERVALO_ROTACION_MS);
    return () => clearInterval(interval);
  }, [activeSlide, slides.length, nextSlide]);

  // Sin contenidos activos el carrusel no se muestra. Mientras se consulta se reserva su mismo espacio.
  const sinContenido = !slides.length;
  const ocultar = sinContenido && (rutaResuelta === rutaConsulta || bannerEstabaVacio(rutaConsulta));

  return {
    slides,
    activeSlide,
    setActiveSlide,
    nextSlide,
    prevSlide,
    handleCtaClick,
    ocultar,
  };
}
