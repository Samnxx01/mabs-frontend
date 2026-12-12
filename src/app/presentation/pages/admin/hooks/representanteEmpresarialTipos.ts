

/** Tipos, constantes y utilidades de RepresentanteEmpresarial, separados del componente y de su hook. */
export const emptyRepresentativeForm = {
  nombre_representante_legal: '',
  cargo_representante_legal: '',
  tipoDocument: '',
  documentoidentidad: '',
  correo_representante: '',
  telefono_representante: '',
  nacionalidads: '',
  prefijo: '',
};

/** Valores del formulario de alta/edición de un representante. */
export type RepresentanteForm = typeof emptyRepresentativeForm;

/** Referencia a un catálogo: llega como id en texto o como objeto poblado. */
export type ReferenciaCatalogo = string | { iud?: string; _id?: string } | null;

/** Representante empresarial tal como lo devuelve el backend (campos opcionales: la API es laxa). */
export interface RepresentanteRegistro extends Record<string, unknown> {
  _id?: string;
  iud?: string;
  nombre_representante_legal?: string;
  cargo_representante_legal?: string;
  tipoDocument?: ReferenciaCatalogo;
  documentoidentidad?: string;
  correo_representante?: string;
  telefono_representante?: string;
  nacionalidads?: ReferenciaCatalogo;
  prefijo?: ReferenciaCatalogo;
  /** Permisos que calcula el backend según la jerarquía del usuario. */
  puedeModificar?: boolean;
  puedeEliminar?: boolean;
  esPropio?: boolean;
}

/** Respuesta del listado de representantes. */
export interface RepresentantesRespuesta extends Record<string, unknown> {
  representantes?: RepresentanteRegistro[];
  accesoGlobal?: boolean;
  puedeCrear?: boolean;
}

/** Opción de tipo de documento del catálogo. */
export interface OpcionTipoDocumento extends Record<string, unknown> {
  iud: string;
  nombreDocumento?: string;
}

/** Opción de nacionalidad del catálogo (el campo conserva el nombre del backend). */
export interface OpcionNacionalidad extends Record<string, unknown> {
  iud: string;
  naciondalidadss?: string;
}

/** Opción de prefijo telefónico del catálogo. */
export interface OpcionPrefijo extends Record<string, unknown> {
  iud: string;
  prefijoTelefonicoPais?: string;
}

/** Id (iud o _id) de una referencia a catálogo, o cadena vacía si no hay. */
export function idReferenciaCatalogo(ref: ReferenciaCatalogo | undefined): string {
  if (!ref) return '';
  if (typeof ref === 'object') return String(ref.iud || ref._id || '');
  return ref;
}
