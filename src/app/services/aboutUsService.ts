/**
 * Contenidos de la sección «Sobre nosotros» (publicidad de la ruta): normalización, carga por bloques y
 * clasificación del destino de sus botones.
 */
import {
  getPublicidadImageUrl,
  obtenerPublicidadesActivas,
  obtenerTiposPublicidad,
  type BannerResponsive,
  type PublicidadModal,
  type TipoPublicidadVisual,
} from '@/app/services/contenidoDestacadoService';
import { isMembresiaReferidosPath } from '@/app/services/referralAttributionService';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';

/** Contenido ya normalizado que dibujan las vistas de la sección. */
export interface AboutUsContenido {
  imagen: string;
  badge: string;
  tituloHtml: string;
  descripcionHtml: string;
  puntosClave: string[];
  botonTexto: string;
  botonLink: string;
  publicidadId?: string;
  bannerResponsive?: BannerResponsive | null;
  ajusteImagen?: 'COVER' | 'CONTAIN';
  imagenModo?: 'LATERAL' | 'FONDO' | 'TEXTO';
  buttonAction?: 'AUTO' | 'REFERIDOS' | 'NAVEGACION';
}

/** Un contenido de la ruta junto al modo en que debe dibujarse. */
export interface BloqueContenido {
  id: string;
  contenido: AboutUsContenido;
  visual: TipoPublicidadVisual;
}

/** Visualización por defecto cuando el tipo aún no está parametrizado. */
const VISUAL_POR_DEFECTO: TipoPublicidadVisual = {
  render: 'SECCION',
  flotante: false,
  posicion: 'INFERIOR_DERECHA',
  ancho: '22rem',
  cerrable: true,
};

/** Traduce el registro de Publicidad al contenido que consume la sección. */
export const mapPublicidadToAboutUs = (publicidad: PublicidadModal): AboutUsContenido => ({
  publicidadId: String(publicidad.iud || publicidad._id || ''),
  imagen: getPublicidadImageUrl(publicidad),
  imagenModo: publicidad.imagenModo,
  bannerResponsive: publicidad.bannerResponsive,
  ajusteImagen: publicidad.ajusteImagen,
  buttonAction: publicidad.buttonAction,
  badge: String(publicidad.subtittle || '').trim(),
  tituloHtml: sanitizeRichText(publicidad.tittle),
  descripcionHtml: sanitizeRichText(publicidad.body),
  puntosClave: (publicidad.puntosClave || [])
    .map((punto) => String(punto || '').trim())
    .filter(Boolean),
  botonTexto: richTextToPlain(publicidad.buttonText),
  botonLink: String(publicidad.buttonLink || '').trim(),
});

/** Un contenido sin título ni descripción no alcanza para renderizar la sección. */
export const tieneContenidoRenderizable = (contenido: AboutUsContenido | null): boolean =>
  !!contenido && (!!richTextToPlain(contenido.tituloHtml) || !!richTextToPlain(contenido.descripcionHtml));

/**
 * Carga los bloques de una ruta. Con sesión el contenido puede venir personalizado por tenant; si falla o no
 * resuelve nada se pide como visitante, para que la sección pública no desaparezca.
 * @param ruta Ruta que se está mostrando.
 * @returns Bloques renderizables y `fallo` cuando tampoco respondió la consulta pública.
 */
export async function consultarBloquesContenido(
  ruta: string,
): Promise<{ bloques: BloqueContenido[]; fallo: boolean }> {
  const consultar = (comoVisitante: boolean) => obtenerPublicidadesActivas({
    path: ruta,
    seccionPath: ruta,
    comoVisitante,
  });
  const tipos = await obtenerTiposPublicidad();

  // El carrusel y el banner tienen sus propios componentes en la página.
  const tieneOtroComponente = (codigo?: string): boolean => {
    const render = tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render;
    return render === 'CARRUSEL' || render === 'BANNER'
      || codigo === 'CARRUSEL' || codigo === 'BANNER';
  };

  const aBloques = (publicidades: PublicidadModal[]): BloqueContenido[] => publicidades
    .filter((item) => item.estado && !tieneOtroComponente(item.presentacion))
    .map((item, indice) => ({
      id: String(item.iud || item._id || item.etiqueta || indice),
      contenido: mapPublicidadToAboutUs(item),
      visual: {
        ...VISUAL_POR_DEFECTO,
        ...(tipos.find((tipo) => tipo.codigo === item.presentacion)?.visual || {}),
      },
    }))
    .filter((bloque) => tieneContenidoRenderizable(bloque.contenido));

  let bloques: BloqueContenido[] = [];
  let fallo = false;

  try {
    bloques = aBloques(await consultar(false));
  } catch (error) {
    console.error('No se pudo cargar el contenido de la sección con la sesión activa:', error);
  }

  if (!bloques.length) {
    try {
      bloques = aBloques(await consultar(true));
    } catch (error) {
      fallo = true;
      console.error('No se pudo cargar el contenido público de la sección:', error);
    }
  }

  return { bloques, fallo };
}

/** Texto del botón sin tildes ni mayúsculas. */
const textoBotonNormalizado = (contenido: AboutUsContenido): string => contenido.botonTexto
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .trim()
  .toLowerCase();

/** El botón inscribe en el programa de referidos (genera enlace) en vez de navegar. */
export const esCtaInscripcionMembresia = (contenido: AboutUsContenido): boolean => {
  if (contenido.buttonAction === 'REFERIDOS') return true;
  if (contenido.buttonAction === 'NAVEGACION') return false;
  return isMembresiaReferidosPath(contenido.botonLink)
    || textoBotonNormalizado(contenido) === 'visitanos';
};

/** Botones que llevan a la tienda («Conoce más nuestra tienda»): su destino se parametriza en Redirects → Tienda. */
export const esCtaTienda = (contenido: AboutUsContenido): boolean => {
  const rutaBoton = String(contenido.botonLink || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
  return textoBotonNormalizado(contenido).includes('tienda')
    || ['/public/render/productos', '/productos', '/tienda'].includes(rutaBoton);
};
