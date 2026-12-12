/**
 * Contenido del banner de afiliados: consulta de la publicidad de tipo BANNER, normalización y
 * decisión de la ruta final del botón.
 */
import {
  getPublicidadImageUrls,
  obtenerPublicidadesActivas,
  obtenerTiposPublicidad,
  type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';

/** Contenido del banner administrado desde el panel de Publicidad. */
export interface BannerContenido {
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
export const mismaRuta = (a: string, b: string): boolean => {
  const norm = (valor: string) => String(valor || '').split('?')[0].replace(/\/+$/, '') || '/';
  return norm(a) === norm(b);
};

/**
 * Ruta a la que navega el botón: el query del acceso (token) manda; la ruta parametrizada solo se usa
 * si coincide con la que habilita el token.
 * @param pathAcceso Ruta con token resuelta por atribución.
 * @param destinoParametrizado Ruta configurada en el panel, si la hay.
 * @returns Ruta final con el query del acceso.
 */
export const rutaFinalAcceso = (pathAcceso: string, destinoParametrizado: string): string => {
  const [ruta, query = ''] = pathAcceso.split('?');
  const rutaFinal = destinoParametrizado && mismaRuta(destinoParametrizado, pathAcceso)
    ? destinoParametrizado.split('?')[0]
    : ruta;
  return query ? `${rutaFinal}?${query}` : rutaFinal;
};

/** Convierte el registro de publicidad en el contenido del banner. */
const contenidoDePublicidad = (publicidad: PublicidadModal): BannerContenido => ({
  publicidadId: String(publicidad.iud || publicidad._id || ''),
  badge: String(publicidad.subtittle || '').trim(),
  tituloHtml: sanitizeRichText(publicidad.tittle),
  descripcionHtml: sanitizeRichText(publicidad.body),
  ctaText: richTextToPlain(publicidad.buttonText),
  ctaLink: String(publicidad.buttonLink || '').trim(),
  imagen: getPublicidadImageUrls(publicidad)[0] || '',
});

/**
 * Busca el banner de una ruta y, si no lo tiene, el de la ruta de respaldo.
 * @param rutaConsulta Ruta que se está mostrando.
 * @param rutaRespaldo Ruta alternativa.
 * @returns Contenido del banner o `null` si no hay ninguno administrado.
 */
export async function consultarBannerAfiliados(
  rutaConsulta: string,
  rutaRespaldo?: string,
): Promise<BannerContenido | null> {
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
  return publicidad ? contenidoDePublicidad(publicidad) : null;
}
