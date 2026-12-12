/** Conversión entre un registro de publicidad, el formulario y el cuerpo que se envía al API. */
import { optimizarImagenSubida } from '@/app/utils/optimizarImagen';
import { type Publicidad, type PublicidadForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { MAX_IMAGENES_PUBLICIDAD } from '@/app/services/contenidoDestacadoService';
import { stripHtml, diapositivasDeRegistro, appendPublicidadFields } from '../publicidadPanelTipos';

/** Id de una referencia populada o cruda (iud público u ObjectId legacy). */
const refId = (ref: unknown): string => {
  const doc = ref as { iud?: unknown; _id?: unknown; id?: unknown };
  return String((typeof ref === 'object' && ref !== null ? (doc.iud || doc._id || doc.id) : ref) || '');
};

/** Estado del formulario para editar un registro existente. */
export const formularioDesdeRegistro = (pub: Publicidad): PublicidadForm => ({
  tittle: pub.tittle || '',
  subtittle: pub.subtittle || '',
  body: pub.body || '',
  etiqueta: pub.etiqueta || '',
  presentacion: pub.presentacion || 'SECCION',
  ajusteImagen: pub.ajusteImagen === 'CONTAIN' ? 'CONTAIN' : 'COVER',
  prioridad: String(pub.prioridad ?? 0),
  seccionRutaId: refId(pub.seccionRuta),
  seccionPath: pub.seccionPath || '',
  puntosClave: (pub.puntosClave || []).join('\n'),
  price: pub.price || '',
  buttonText: pub.buttonText || '',
  buttonLink: pub.buttonLink || '',
  patrocinadorCorporativoId: pub.patrocinadorCorporativoId || '',
  patrocinadorReferidos: pub.patrocinadorReferidos || '',
  bannerResponsive: pub.bannerResponsive || null,
  imagenModo: pub.imagenModo || 'LATERAL',
  buttonAction: pub.buttonAction || 'AUTO',
  estado: pub.estado !== false,
  scopeTipo: pub.scope?.tipo || 'GENERAL',
  tenantSuperAdminId: '',
  tenantGlobalId: refId(pub.scope?.tenantGlobal),
  tenantCorporativoId: refId(pub.scope?.tenantCorporativo),
  routeIds: (pub.scope?.rutasSeguridad || []).map(refId).filter(Boolean),
  routePaths: pub.scope?.rutasPaths || [],
  // Las imagenes solo se reemplazan si se eligen nuevas.
  imgs: [],
  diapositivas: diapositivasDeRegistro(pub),
});

/**
 * Valida el formulario y arma el `FormData` de alta o edición, con las imágenes ya optimizadas.
 * Lanza un error con el mensaje a mostrar cuando algo falta o excede el máximo.
 */
export async function construirCuerpoPublicidad(form: PublicidadForm, editandoId: string): Promise<FormData> {
  // Al editar, la imagen actual se conserva si no se elige una nueva.
  const totalImagenesNuevas = form.imgs.length + form.diapositivas.filter((d) => d.archivo).length;
  if (!totalImagenesNuevas && !editandoId) {
    throw new Error('Selecciona al menos una imagen.');
  }
  if (form.imgs.length > MAX_IMAGENES_PUBLICIDAD) {
    throw new Error(`Se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes por registro.`);
  }
  if (!form.etiqueta.trim()) {
    throw new Error('Escribe una etiqueta para identificar el registro.');
  }
  // El editor enriquecido nunca entrega cadena vacia: se valida el texto sin formato.
  if (!stripHtml(form.tittle)) {
    throw new Error('Escribe el titulo.');
  }
  if (!stripHtml(form.body)) {
    throw new Error('Escribe la descripcion.');
  }
  if (form.scopeTipo === 'TENANT_RUTA' && form.routePaths.length === 0) {
    throw new Error('Selecciona al menos una ruta de seguridad.');
  }

  const body = new FormData();
  appendPublicidadFields(body, form);
  // Todas van con el mismo nombre: express-fileupload las entrega como arreglo.
  // Las imágenes de las diapositivas se anexan después, y cada diapositiva
  // guarda el índice que le corresponde dentro de ese arreglo.
  const archivos: File[] = [...form.imgs];
  const diapositivasPayload = form.diapositivas.map((diapo, orden) => {
    let imagenIndice = -1;
    if (diapo.archivo) {
      imagenIndice = archivos.length;
      archivos.push(diapo.archivo);
    }
    return {
      tittle: diapo.tittle,
      subtittle: diapo.subtittle,
      body: diapo.body,
      price: diapo.price,
      buttonText: diapo.buttonText,
      buttonLink: diapo.buttonLink,
      imgId: diapo.imgId,
      imagenIndice,
      orden,
    };
  });

  if (archivos.length > MAX_IMAGENES_PUBLICIDAD) {
    throw new Error(`Entre la galeria y las diapositivas se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes.`);
  }

  body.append('diapositivas', JSON.stringify(diapositivasPayload));
  // Los primeros archivos son la galeria del registro; los siguientes
  // pertenecen a cada diapositiva y no deben tocar la imagen principal.
  body.append('galeriaCount', String(form.imgs.length));
  (await Promise.all(archivos.map(optimizarImagenSubida))).forEach((archivo) => body.append('img', archivo));
  return body;
}
