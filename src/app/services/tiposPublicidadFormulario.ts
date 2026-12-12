/**
 * Formulario del catálogo de tipos de publicidad: borrador, etiquetas, validación y payload.
 * Solo funciones puras; las peticiones viven en `contenidoDestacadoService`.
 */
import type {
  PublicidadPosicion,
  PublicidadRender,
  TipoPublicidad,
} from '@/app/services/contenidoDestacadoService';

/** Borrador del formulario de un tipo. */
export interface TipoPublicidadForm {
  codigo: string;
  nombre: string;
  descripcion: string;
  orden: string;
  estado: boolean;
  // Visualización: define cómo se dibuja el contenido de este tipo.
  render: PublicidadRender;
  flotante: boolean;
  posicion: PublicidadPosicion;
  ancho: string;
  cerrable: boolean;
}

/** Formulario en blanco. */
export const TIPO_PUBLICIDAD_VACIO: TipoPublicidadForm = {
  codigo: '',
  nombre: '',
  descripcion: '',
  orden: '0',
  estado: true,
  render: 'SECCION',
  flotante: false,
  posicion: 'INFERIOR_DERECHA',
  ancho: '22rem',
  cerrable: true,
};

/** Texto visible de cada forma de dibujar. */
export const ETIQUETAS_RENDER: Record<PublicidadRender, string> = {
  SECCION: 'Seccion completa (ancho de la pagina)',
  TARJETA: 'Tarjeta (widget)',
  MODAL: 'Modal emergente',
  CARRUSEL: 'Diapositiva del banner principal',
  BANNER: 'Banner de invitacion (imagen + llamado a la accion)',
};

/** Texto visible de cada posición flotante. */
export const ETIQUETAS_POSICION: Record<PublicidadPosicion, string> = {
  SUPERIOR_IZQUIERDA: 'Arriba a la izquierda',
  SUPERIOR_CENTRO: 'Arriba al centro',
  SUPERIOR_DERECHA: 'Arriba a la derecha',
  CENTRO_IZQUIERDA: 'Centro a la izquierda',
  CENTRO: 'Centro de la pantalla',
  CENTRO_DERECHA: 'Centro a la derecha',
  INFERIOR_IZQUIERDA: 'Abajo a la izquierda',
  INFERIOR_CENTRO: 'Abajo al centro',
  INFERIOR_DERECHA: 'Abajo a la derecha',
};

/** Id público del tipo. */
export const idTipoPublicidad = (tipo: TipoPublicidad): string => tipo.iud || tipo._id || '';

/** Carga un tipo existente en el formulario, completando los valores de visualización. */
export const formularioDesdeTipo = (tipo: TipoPublicidad): TipoPublicidadForm => ({
  codigo: tipo.codigo || '',
  nombre: tipo.nombre || '',
  descripcion: tipo.descripcion || '',
  orden: String(tipo.orden ?? 0),
  estado: tipo.estado !== false,
  render: tipo.visual?.render || 'SECCION',
  flotante: tipo.visual?.flotante === true,
  posicion: tipo.visual?.posicion || 'INFERIOR_DERECHA',
  ancho: tipo.visual?.ancho || '22rem',
  cerrable: tipo.visual?.cerrable !== false,
});

/** Cambia la forma de dibujar; solo tarjetas y modales pueden quedar flotantes. */
export const cambiarRenderTipo = (form: TipoPublicidadForm, render: PublicidadRender): TipoPublicidadForm => ({
  ...form,
  render,
  // Una sección o un carrusel nunca flotan.
  flotante: render === 'TARJETA' || render === 'MODAL' ? form.flotante : false,
});

/** Cuerpo de la petición de alta o edición. */
export const construirPayloadTipo = (form: TipoPublicidadForm) => ({
  codigo: form.codigo.trim().toUpperCase().replace(/\s+/g, '_'),
  nombre: form.nombre.trim(),
  descripcion: form.descripcion.trim(),
  orden: Number(form.orden || 0),
  estado: form.estado,
  visual: {
    render: form.render,
    flotante: form.flotante,
    posicion: form.posicion,
    ancho: form.ancho.trim() || '22rem',
    cerrable: form.cerrable,
  },
});

/**
 * Comprueba los campos obligatorios.
 * @param payload Cuerpo ya normalizado.
 * @param editando Al editar no se exige el código.
 * @returns Mensaje de error o `null`.
 */
export const validarPayloadTipo = (
  payload: ReturnType<typeof construirPayloadTipo>,
  editando: boolean,
): string | null => {
  if (!payload.nombre) return 'Escribe el nombre del tipo.';
  if (!editando && !payload.codigo) return 'Escribe el codigo del tipo.';
  return null;
};
