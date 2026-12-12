import type { BannerResponsive, PublicidadDiapositiva, TrazabilidadColor } from '@/app/services/contenidoDestacadoService';
export type PublicidadScopeTipo = 'GENERAL' | 'TENANT_RUTA';
export type PublicidadPresentacion = string;
export type Publicidad = {
  id?: string;
  iud?: string;
  _id?: string;
  tittle?: string;
  subtittle?: string;
  body?: string;
  etiqueta?: string;
  presentacion?: PublicidadPresentacion;
  ajusteImagen?: 'COVER' | 'CONTAIN';
  patrocinadorCorporativoId?: string;
  patrocinadorReferidos?: string;
  bannerResponsive?: BannerResponsive | null;
  imagenModo?: 'LATERAL' | 'FONDO' | 'TEXTO';
  buttonAction?: 'AUTO' | 'REFERIDOS' | 'NAVEGACION';
  seccionRuta?: { _id?: string; iud?: string; name?: string; path?: string } | string | null;
  seccionPath?: string;
  puntosClave?: string[];
  diapositivas?: PublicidadDiapositiva[];
  img?: { _id?: string; iud?: string; id?: string } | string | null;
  imagenes?: Array<{ _id?: string; iud?: string; id?: string } | string>;
  tokensColor?: string[];
  trazabilidadColor?: TrazabilidadColor;
  price?: string;
  buttonText?: string;
  buttonLink?: string;
  estado?: boolean;
  prioridad?: number;
  scope?: {
    tipo?: PublicidadScopeTipo;
    // any intencional: el servidor devuelve la entidad poblada (objeto) o solo su id (texto) y los paneles de
    // pages/admin la leen con ambas formas; estrecharlo exige reescribir esos consumidores (fuera de esta zona).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tenantGlobal?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tenantCorporativo?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rutasSeguridad?: any[];
    rutasPaths?: string[];
  };
};
export type PublicidadForm = {
  tittle: string;
  subtittle: string;
  body: string;
  etiqueta: string;
  presentacion: PublicidadPresentacion;
  ajusteImagen: 'COVER' | 'CONTAIN';
  patrocinadorCorporativoId?: string;
  patrocinadorReferidos?: string;
  bannerResponsive?: BannerResponsive | null;
  imagenModo?: 'LATERAL' | 'FONDO' | 'TEXTO';
  buttonAction?: 'AUTO' | 'REFERIDOS' | 'NAVEGACION';
  /** Orden de aparición cuando varios registros comparten ruta: mayor va primero. */
  prioridad: string;
  seccionRutaId: string;
  seccionPath: string;
  puntosClave: string;
  price: string;
  buttonText: string;
  buttonLink: string;
  estado: boolean;
  scopeTipo: PublicidadScopeTipo;
  tenantSuperAdminId: string;
  tenantGlobalId: string;
  tenantCorporativoId: string;
  routeIds: string[];
  routePaths: string[];
  /** Hasta MAX_IMAGENES_PUBLICIDAD archivos; en carrusel, una diapositiva cada uno. */
  imgs: File[];
  /** Diapositivas parametrizadas del carrusel. */
  diapositivas: DiapositivaForm[];
};
/** Diapositiva en edición: su imagen puede ser nueva (archivo) o la ya guardada. */
export type DiapositivaForm = {
  tittle: string;
  subtittle: string;
  body: string;
  price: string;
  buttonText: string;
  buttonLink: string;
  /** Id de la imagen que ya tiene la diapositiva (se conserva si no se sube otra). */
  imgId: string;
  imgUrl: string;
  archivo: File | null;
};
