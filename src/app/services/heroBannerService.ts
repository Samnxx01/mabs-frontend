/**
 * Diapositivas del carrusel principal: consulta con respaldo como visitante y conversión de cada
 * contenido de publicidad en diapositivas.
 */
import {
  getPublicidadImageUrls,
  getDiapositivaImageUrl,
  obtenerPublicidadesActivas,
  type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { richTextToPlain } from '@/app/utils/sanitizeRichText';

/** Diapositiva lista para pintar. */
export interface DiapositivaCarrusel {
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
 * @param publicidad Contenido de tipo carrusel.
 * @param index Posición del contenido; respaldo para el id.
 */
export const diapositivasDePublicidad = (publicidad: PublicidadModal, index: number): DiapositivaCarrusel[] => {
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

/**
 * Consulta las diapositivas de una ruta. El carrusel propio de la ruta tiene prioridad sobre el que no
 * tiene ruta; con la sesión sin resultados se reintenta como visitante.
 * @param ruta Ruta que se está mostrando.
 * @returns Diapositivas con imagen y `fallo` cuando tampoco respondió la consulta como visitante.
 */
export async function consultarDiapositivasCarrusel(
  ruta: string,
): Promise<{ diapositivas: DiapositivaCarrusel[]; fallo: boolean }> {
  const consultar = (comoVisitante: boolean, conRuta: boolean) => obtenerPublicidadesActivas({
    path: ruta,
    // Sin `seccionPath` se resuelven los carruseles que no tienen
    // ruta asignada; al ser de tipo CARRUSEL su lugar es este banner.
    ...(conRuta ? { seccionPath: ruta } : {}),
    presentacion: 'CARRUSEL',
    comoVisitante,
  });

  // Se piden a la vez para no sumar dos esperas cuando la ruta no tiene carrusel propio.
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

  const diapositivas = publicidades.flatMap(diapositivasDePublicidad).filter((slide) => Boolean(slide.image));
  return { diapositivas, fallo };
}
