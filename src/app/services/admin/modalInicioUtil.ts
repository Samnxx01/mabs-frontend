/**
 * Reglas puras del modal de inicio: forma del formulario, adaptación del documento del backend, validación
 * y armado del FormData.
 */

export interface Publicidad {
  id: string;
  tittle: string;
  subtittle?: string;
  body: string;
  price?: number;
  buttonText?: string;
  buttonLink?: string;
  fileUrl?: string;
  createdAt?: string;
}

/** Documento tal como lo devuelve el listado. */
export interface PublicidadCruda {
  id?: string;
  _id?: string;
  tittle: string;
  subtittle?: string;
  body: string;
  price?: number;
  buttonText?: string;
  buttonLink?: string;
  img?: string | { _id?: string } | null;
  creadoEl?: string;
  createdAt?: string;
}

export interface FormularioPublicidad {
  tittle: string;
  subtittle: string;
  body: string;
  price: string;
  buttonText: string;
  buttonLink: string;
  file: File | null;
  filePreview: string | null;
}

export type ModoPublicidad = 'add' | 'edit' | 'view';

export const FORMULARIO_PUBLICIDAD_VACIO: FormularioPublicidad = {
  tittle: '',
  subtittle: '',
  body: '',
  price: '',
  buttonText: '',
  buttonLink: '',
  file: null,
  filePreview: null,
};

/** Tipos de archivo admitidos (imagen o video). */
export const TIPOS_ARCHIVO_PUBLICIDAD = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];

/** Adapta el documento del backend, construyendo la URL del archivo desde el objeto `img`. */
export const adaptarPublicidad = (pub: PublicidadCruda, apiBaseUrl: string): Publicidad => {
  let fileUrl: string | null = null;
  if (pub.img) {
    if (typeof pub.img === 'string') {
      fileUrl = `${apiBaseUrl}/api/files/${pub.img}`;
    } else if (pub.img._id) {
      fileUrl = `${apiBaseUrl}/api/files/${pub.img._id}`;
    }
  }

  return {
    id: pub.id || pub._id,
    tittle: pub.tittle,
    subtittle: pub.subtittle,
    body: pub.body,
    price: pub.price,
    buttonText: pub.buttonText,
    buttonLink: pub.buttonLink,
    fileUrl,
    createdAt: pub.creadoEl || pub.createdAt,
  } as unknown as Publicidad;
};

/** Formulario precargado para editar o ver una publicidad. */
export const formularioDesdePublicidad = (publicidad: Publicidad): FormularioPublicidad => ({
  tittle: publicidad.tittle,
  subtittle: publicidad.subtittle || '',
  body: publicidad.body,
  price: publicidad.price?.toString() || '',
  buttonText: publicidad.buttonText || '',
  buttonLink: publicidad.buttonLink || '',
  file: null,
  filePreview: publicidad.fileUrl || null,
});

/** Primer error del formulario, o null. */
export const validarPublicidad = (formData: FormularioPublicidad, modo: ModoPublicidad): string | null => {
  if (!formData.tittle.trim()) return 'El título es obligatorio';
  if (!formData.body.trim()) return 'El cuerpo es obligatorio';
  if (modo === 'add' && !formData.file) return 'Debe seleccionar una imagen o video';
  return null;
};

/** FormData multipart del alta o la actualización; los opcionales vacíos no viajan. */
export const construirFormDataPublicidad = (formData: FormularioPublicidad): FormData => {
  const cuerpo = new FormData();
  cuerpo.append('tittle', formData.tittle);
  cuerpo.append('subtittle', formData.subtittle);
  cuerpo.append('body', formData.body);
  if (formData.price) cuerpo.append('price', formData.price);
  if (formData.buttonText) cuerpo.append('buttonText', formData.buttonText);
  if (formData.buttonLink) cuerpo.append('buttonLink', formData.buttonLink);
  if (formData.file) cuerpo.append('file', formData.file);
  return cuerpo;
};
