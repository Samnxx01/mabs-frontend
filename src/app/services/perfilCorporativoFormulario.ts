/**
 * Formulario de alta de perfil corporativo: borrador, catálogo de sociedades sin duplicados y fechas.
 */
import { format, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { resolveEntityPublicId, type EntityRef } from '@/app/utils/entityPublicId';

/** Borrador del perfil corporativo. */
export interface PerfilCorporativoForm {
  razon_social: string;
  titulo: string;
  descripcion: string;
  represeLegaEmpresa: string;
  nit_ruc_rtn: string;
  tipo_sociedad: string;
  direccion_empresa: string;
  direccion_empresa_relacion: string;
  movil_corporativo: string;
  descripcion_mision_empresa: string;
  descripcion_vision_empresa: string;
  fecha_constitucion: string;
  camara_comercio: string;
  estado: boolean;
}

/** Formulario en blanco. */
export const PERFIL_CORPORATIVO_VACIO: PerfilCorporativoForm = {
  razon_social: '',
  titulo: '',
  descripcion: '',
  represeLegaEmpresa: '',
  nit_ruc_rtn: '',
  tipo_sociedad: '',
  direccion_empresa: '',
  direccion_empresa_relacion: '',
  movil_corporativo: '',
  descripcion_mision_empresa: '',
  descripcion_vision_empresa: '',
  fecha_constitucion: '',
  camara_comercio: '',
  estado: false,
};

/** Datos de un tipo de sociedad, planos o dentro de `tipo_sociedad` poblado. */
export interface TipoSociedadDatos {
  tipo_sociedad?: string;
  nombre_sociedad?: string;
}

/** Fila del catálogo de sociedades. */
export type SociedadCatalogo = NonNullable<EntityRef> & {
  tipo_sociedad?: string | TipoSociedadDatos;
  nombre_sociedad?: string;
};

/** Representante legal ofrecido en el formulario. */
export type RepresentanteCatalogo = NonNullable<EntityRef> & { nombre_representante_legal?: string };

/** Sede ofrecida en el formulario. */
export type DireccionCatalogo = NonNullable<EntityRef> & {
  ciudad?: { nombre_ciudad?: string };
  telefono_empresa?: string;
};

/** Clave de comparación para filas sin id. */
const claveSociedad = (item: SociedadCatalogo): string =>
  `${String(item?.tipo_sociedad || '').trim()}|${String(item?.nombre_sociedad || '').trim()}`;

/** Quita sociedades repetidas por id y, si no tienen, por tipo y nombre. */
export const sociedadesUnicas = (sociedades: SociedadCatalogo[]): SociedadCatalogo[] =>
  sociedades.filter((item, index, array) => {
    const id = resolveEntityPublicId(item);
    if (id) {
      return array.findIndex((candidate) => resolveEntityPublicId(candidate) === id) === index;
    }
    const key = claveSociedad(item);
    return array.findIndex((candidate) => claveSociedad(candidate) === key) === index;
  });

/** Texto de la opción de sociedad. */
export const etiquetaSociedad = (item: SociedadCatalogo): string => {
  const catalogo: TipoSociedadDatos = typeof item.tipo_sociedad === 'object'
    ? item.tipo_sociedad
    : item as TipoSociedadDatos;
  return `${catalogo.tipo_sociedad || catalogo.nombre_sociedad || 'Sociedad'} - ${item.nombre_sociedad ?? ''}`;
};

/** Fecha larga en español, o `null` si no hay una fecha válida. */
export const fechaConstitucionLegible = (valor: string): string | null =>
  valor && isValid(parseISO(valor)) ? format(parseISO(valor), 'PPP', { locale: es }) : null;

/** Fecha elegida en el calendario con el formato que guarda el formulario. */
export const fechaFormulario = (fecha?: Date): string => (fecha ? format(fecha, 'yyyy-MM-dd') : '');

/** Solo se admiten fechas entre 1900 y hoy. */
export const fechaConstitucionNoPermitida = (fecha: Date): boolean =>
  fecha > new Date() || fecha < new Date('1900-01-01');
