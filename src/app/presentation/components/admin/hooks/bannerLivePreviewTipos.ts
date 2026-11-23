import { type PublicidadForm } from '../publicidadFormTypes';

/** Tipos, constantes y utilidades de BannerLivePreview, separados del componente y de su hook. */
export type BannerPreviewForm = Pick<PublicidadForm,
  'tittle' | 'subtittle' | 'body' | 'buttonText' | 'buttonLink' | 'imagenModo' | 'ajusteImagen' | 'bannerResponsive'>;

export type Props = { form: BannerPreviewForm; archivo?: File; imagenActual?: string };
