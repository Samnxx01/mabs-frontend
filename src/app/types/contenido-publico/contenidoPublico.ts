/** Contratos compartidos del contenido publico, independientes de sus vistas. */
import type { BannerResponsive, TipoPublicidadVisual } from '@/app/services/contenidoDestacadoService';

export interface PerfilData {
    razon_social?: string;
    movil_corporativo?: number;
    direccion_empresa?: string;
    url_mapa?: string;
    regisUsuario?: {
        correo?: string;
    };
    direccion_empresa_relacion?: {
        telefono_empresa?: string;
        correo_empresa?: string;
        horario_atencion?: string;
        ciudad?: {
            nombre_ciudad?: string;
        };
        departamento_estado?: {
            nombre_Dapartamento?: string;
            nombre_Departamento?: string;
        };
        prefijo?: {
            prefijoTelefonicoPais?: string;
        };
    };
}

export interface ContactInfo {
    phone: string;
    email: string;
    address: string;
    mapUrl: string;
}

export interface Slide {
    id: string;
    /** Texto alternativo accesible; no se muestra sobre la imagen. */
    titlePlain: string;
    image: string;
    ajusteImagen: 'COVER' | 'CONTAIN';
    cta: string;
    ctaLink: string;
}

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

export interface BannerFijo {
    badge: string;
    titulo: string;
    descripcion: string;
    textoBoton: string;
    imagen: string;
    /** COMPLETA: la imagen ocupa todo el banner. */
    imagenModo?: 'LATERAL' | 'COMPLETA';
    ajusteImagen?: 'CONTAIN' | 'COVER';
    /** Contenido sobre la imagen completa; con NADA toda la imagen es el botón. */
    sobreImagen?: 'NADA' | 'BOTON' | 'TEXTOS';
    /** Posición del botón sobre la imagen, en porcentaje; por defecto abajo al centro. */
    botonX?: number;
    botonY?: number;
}

export interface BloqueContenido {
    id: string;
    etiqueta?: string;
    contenido: AboutUsContenido;
    visual: TipoPublicidadVisual;
}

