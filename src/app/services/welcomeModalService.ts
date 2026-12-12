/**
 * Contenido del modal publicitario de bienvenida: carga, validación y destino del botón.
 */
import {
    getPublicidadImageUrl,
    obtenerPublicidadModalActiva,
    obtenerTiposPublicidad,
    type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { getGovernedTiendaPath, isGovernedPathDisabled } from '@/app/services/governedNavigation';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';

export interface ContenidoModalBienvenida {
    /** HTML con los estilos parametrizados desde el panel. */
    titleHtml: string;
    /** Texto sin formato para el titulo accesible y las validaciones. */
    titlePlain: string;
    subtitle: string;
    bodyHtml: string;
    bodyPlain: string;
    price: string;
    buttonText: string;
    buttonLink: string;
    imageUrl: string;
}

/** Traduce el registro de publicidad al contenido que pinta el modal. */
export const construirContenidoModal = (publicidad: PublicidadModal): ContenidoModalBienvenida => ({
    titleHtml: sanitizeRichText(publicidad.tittle),
    titlePlain: richTextToPlain(publicidad.tittle),
    subtitle: String(publicidad.subtittle || '').trim(),
    bodyHtml: sanitizeRichText(publicidad.body),
    bodyPlain: richTextToPlain(publicidad.body),
    price: publicidad.price ? String(publicidad.price) : '',
    buttonText: richTextToPlain(publicidad.buttonText),
    buttonLink: String(publicidad.buttonLink || '').trim(),
    imageUrl: getPublicidadImageUrl(publicidad),
});

/**
 * Pide el modal activo de la ruta. Devuelve null cuando no hay nada que mostrar: registro apagado,
 * contenido que no es de tipo modal o sin título o cuerpo.
 */
export const obtenerContenidoModalBienvenida = async (path: string): Promise<ContenidoModalBienvenida | null> => {
    const [publicidad, tipos] = await Promise.all([
        obtenerPublicidadModalActiva({ path }),
        obtenerTiposPublicidad(),
    ]);

    // Solo se abre con contenido de tipo modal: un carrusel, un banner
    // o una sección tienen su propio componente en la página.
    const render = tipos.find((tipo) => tipo.codigo === publicidad?.presentacion)?.visual?.render
        || publicidad?.presentacion;
    const esModal = !publicidad?.presentacion || render === 'MODAL';

    if (!publicidad?.estado || !esModal) return null;

    const content = construirContenidoModal(publicidad);
    return content.titlePlain && content.bodyPlain ? content : null;
};

/**
 * El destino se centraliza en Gobernanza → Redirects del módulo («Tienda»). El enlace del registro de
 * Publicidad queda solo como respaldo mientras no se haya parametrizado ese redirect.
 * «Activo» apagado en Redirects → el botón no se muestra.
 */
export const resolverDestinoBotonModal = (buttonLink?: string): string =>
    isGovernedPathDisabled('tienda') ? '' : (getGovernedTiendaPath() || buttonLink || '');

/** Indica si el destino es una URL absoluta (fuera del enrutador de la aplicación). */
export const esDestinoExterno = (destino: string): boolean => /^https?:\/\//i.test(destino);
