/** Adaptadores puros del contenido; conservan textos, precedencias y criterios vigentes. */
import { getPublicidadImageUrl, getPublicidadImageUrls, getDiapositivaImageUrl, type PublicidadModal, type TipoPublicidadVisual } from '@/app/services/contenidoDestacadoService';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';
import { isMembresiaReferidosPath } from '@/app/services/referralAttributionService';
import type { PerfilData, AboutUsContenido, Slide } from '@/app/types/contenido-publico/contenidoPublico';

export const buildGoogleMapsEmbedUrl = (address: string): string => {
    const query = address.trim();
    return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : '';
};

export const buildAddressLabel = (perfil: PerfilData): string => {
    const ciudad = perfil.direccion_empresa_relacion?.ciudad?.nombre_ciudad?.trim();
    const departamentoEstado = perfil.direccion_empresa_relacion?.departamento_estado;
    const departamento = (
        departamentoEstado?.nombre_Dapartamento || departamentoEstado?.nombre_Departamento
    )?.trim();
    const direccion = perfil.direccion_empresa?.trim();

    return [direccion, ciudad, departamento].filter(Boolean).join(', ');
};

export const buildPhoneLabel = (perfil: PerfilData): string => {
    const prefijo = perfil.direccion_empresa_relacion?.prefijo?.prefijoTelefonicoPais?.trim() || '';
    const telefono =
        perfil.direccion_empresa_relacion?.telefono_empresa?.trim() ||
        (perfil.movil_corporativo ? String(perfil.movil_corporativo) : '');

    return telefono ? `${prefijo} ${telefono}`.trim() : '';
};

export const buildEmailLabel = (perfil: PerfilData): string => {
    return (
        perfil.direccion_empresa_relacion?.correo_empresa?.trim() ||
        perfil.regisUsuario?.correo?.trim() ||
        ''
    );
};

export const toSlides = (publicidad: PublicidadModal, index: number): Slide[] => {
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

export const tieneContenidoRenderizable = (contenido: AboutUsContenido | null): boolean =>
    !!contenido && (!!richTextToPlain(contenido.tituloHtml) || !!richTextToPlain(contenido.descripcionHtml));

export const mismaRuta = (a: string, b: string): boolean => {
    const norm = (valor: string) => String(valor || '').split('?')[0].replace(/\/+$/, '') || '/';
    return norm(a) === norm(b);
};

export const VISUAL_POR_DEFECTO: TipoPublicidadVisual = {
    render: 'SECCION',
    flotante: false,
    posicion: 'INFERIOR_DERECHA',
    ancho: '22rem',
    cerrable: true,
};

export const esCtaInscripcionMembresia = (contenido: AboutUsContenido): boolean => {
        if (contenido.buttonAction === 'REFERIDOS') return true;
        if (contenido.buttonAction === 'NAVEGACION') return false;
        const textoBoton = contenido.botonTexto
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();

        return isMembresiaReferidosPath(contenido.botonLink)
            || textoBoton === 'visitanos';
    };

export const esCtaTienda = (contenido: AboutUsContenido): boolean => {
        const textoBoton = contenido.botonTexto
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .trim()
            .toLowerCase();
        const rutaBoton = String(contenido.botonLink || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
        return textoBoton.includes('tienda')
            || ['/public/render/productos', '/productos', '/tienda'].includes(rutaBoton);
    };
