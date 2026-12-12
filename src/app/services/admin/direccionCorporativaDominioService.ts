/**
 * @module Casos de uso y adaptacion de direcciones corporativas.
 * Centraliza relaciones legacy, catalogos, etiquetas y payloads; no depende de React.
 * Los object ids auxiliares del formulario no se envian al actualizar.
 */
import * as api from './direccionCorporativaService';
export interface DireccionCorporativaForm {
  paisId: string; depId: string; ciudadId: string; prefijoId: string;
  telefono_empresa: string; correo_empresa: string; horario_atencion: string;
}
/** Identificador del contrato legacy: llega como número o como texto según la colección. */
type IdLegacy = string | number;
/** Ciudad de un departamento del catálogo. */
export interface CiudadCatalogo { ciudadId: string; nombre_ciudad?: string }
/** Departamento del catálogo de ubicaciones, con sus ciudades. */
export interface DepartamentoCatalogo {
  departamentoId: string; nombre_Departamento?: string; ciudades?: CiudadCatalogo[];
}
/** País del catálogo de ubicaciones. */
export interface PaisCatalogo { Id: string; nombre_pais?: string }
/** Prefijo telefónico del catálogo. */
export interface PrefijoCatalogo { iud: string; _id?: string; prefijoTelefonicoPais?: string }
/** Relación poblada de una dirección (departamento, ciudad o prefijo): trae solo los campos que aplican. */
export interface RelacionDireccion {
  _id?: string; iud?: string;
  Id?: IdLegacy; departamentoId?: IdLegacy; nombre_Departamento?: string;
  ciudadId?: IdLegacy; nombre_ciudad?: string;
  prefijoTelefonicoPais?: string;
}
// Las relaciones pobladas conservan los campos variables del contrato legacy.
export interface DireccionCorporativaRegistro {
  _id?: string; iud?: string;
  departamento_estado?: RelacionDireccion | null;
  ciudad?: RelacionDireccion | null;
  prefijo?: RelacionDireccion | null;
  depId?: IdLegacy; ciudadId?: IdLegacy; prefijoId?: IdLegacy;
  telefono_empresa?: string; correo_empresa?: string; horario_atencion?: string;
  [campo: string]: unknown;
}
const DEPARTAMENTO_NOMBRES: Record<string, string> = {
  '1': 'Amazonas', '2': 'Antioquia', '3': 'Arauca', '4': 'Atlántico', '5': 'Bogotá D.C.',
  '6': 'Bolívar', '7': 'Boyacá', '8': 'Caldas', '9': 'Caquetá', '10': 'Casanare',
  '11': 'Cauca', '12': 'Cesar', '13': 'Chocó', '14': 'Córdoba', '15': 'Cundinamarca',
  '16': 'Guainía', '17': 'Guaviare', '18': 'Huila', '19': 'La Guajira', '20': 'Magdalena',
  '21': 'Meta', '22': 'Nariño', '23': 'Norte de Santander', '24': 'Putumayo', '25': 'Quindío',
  '26': 'Risaralda', '27': 'San Andrés y Providencia', '28': 'Santander', '29': 'Sucre',
  '30': 'Tolima', '31': 'Valle del Cauca', '32': 'Vaupés', '33': 'Vichada'
};

/** Nombre del selector: conserva el respaldo del catálogo histórico por departamento. */
export function etiquetaDepartamentoCatalogo(departamento: { departamentoId?: string | number; nombre_Departamento?: string }) {
  return DEPARTAMENTO_NOMBRES[String(departamento.departamentoId)] || departamento.nombre_Departamento;
}


/** Adapta la primera direccion tanto en array directo como en respuesta direcciones. */
export async function cargarDireccionCorporativa() {
  const res = await api.getConfigParametrizacionDireccionCoporativa();
  const lista = Array.isArray(res?.direcciones) ? res.direcciones : Array.isArray(res) ? res : [];
  return lista[0] || null;
}
/** Consulta ubicaciones y prefijos en paralelo, conservando valores por defecto. */
export async function cargarCatalogosDireccion(): Promise<{ paises: PaisCatalogo[]; departamentos: DepartamentoCatalogo[]; prefijos: PrefijoCatalogo[] }> {
  const [location, prefijosRes] = await Promise.all([
    api.getSeguridadListarPaisesDepartamentosCiudades(), api.getPerfilSeguridadListarTipoPrefijo(),
  ]);
  return { paises: location?.pais ? [location.pais] : [], departamentos: location?.departamentos || [], prefijos: prefijosRes?.prefijos || [] };
}
/** Construye un borrador independiente desde relaciones pobladas o referencias legacy. */
export function formularioDireccionCorporativa(dir: DireccionCorporativaRegistro) {
    const depId = dir.departamento_estado?.Id || dir.depId || '';
    const ciudadId = dir.ciudad?.ciudadId || dir.ciudadId || '';
    const prefijoId = dir.prefijo?.iud || dir.prefijo?._id || dir.prefijoId || '';

    const depObjectId = dir.departamento_estado?._id || '';
    const ciudadObjectId = dir.ciudad?._id || '';
    const prefijoObjectId = dir.prefijo?.iud || dir.prefijo?._id || '';

    const formData = {
      paisId: '1',
      depId: String(depId),
      ciudadId: String(ciudadId),
      prefijoId: String(prefijoId),
      depObjectId: String(depObjectId),
      ciudadObjectId: String(ciudadObjectId),
      prefijoObjectId: String(prefijoObjectId),
      telefono_empresa: dir.telefono_empresa || '',
      correo_empresa: dir.correo_empresa || '',
      horario_atencion: dir.horario_atencion || '',
    };


    return formData;
}
/** Resuelve ciudades por departamento con ids numericos o de texto. */
export function ciudadesDepartamento(departamentos: DepartamentoCatalogo[], depId: string) {
  if (!depId) return [];
  return departamentos.find(d => String(d.departamentoId) === String(depId))?.ciudades || [];
}
/** Enriquece la respuesta de alta con las referencias elegidas sin mutar la respuesta. */
export async function crearDireccionCorporativa(form: DireccionCorporativaForm) {
  const res = await api.postConfiguracionParametrizacionDireccionPublica(form);
  return { ...res, direccion: res?.direccion ? { ...res.direccion, depId: form.depId, ciudadId: form.ciudadId, prefijoId: form.prefijoId } : null };
}
/** Exige id y envia solo los campos editables, excluyendo referencias auxiliares de UI. */
export async function actualizarDireccionCorporativa(direccion: DireccionCorporativaRegistro | null, form: DireccionCorporativaForm) {
  const id = direccion?.iud || direccion?._id;
  if (!id) throw new Error('No se encontró el ID de la dirección');
  const { paisId, depId, ciudadId, prefijoId, telefono_empresa, correo_empresa, horario_atencion } = form;
  return api.putConfiguracionParametrizacionActualizarDireccionPublica(id, { paisId, depId, ciudadId, prefijoId, telefono_empresa, correo_empresa, horario_atencion });
}
/** Resuelve nombres desde catalogos, relaciones pobladas y respaldos legacy. */
export function etiquetasDireccionCorporativa(activeAddress: DireccionCorporativaRegistro | null, departamentos: DepartamentoCatalogo[], prefijos: PrefijoCatalogo[]) {
  const getLabelDepartamento = () => {
    const depData = activeAddress?.departamento_estado;
    const id = depData?.Id || depData?.departamentoId || activeAddress?.depId;

    const dep = departamentos.find(d => String(d.departamentoId) === String(id));
    const label = dep?.nombre_Departamento || depData?.nombre_Departamento || DEPARTAMENTO_NOMBRES[String(id)] || id;

    return label;
  };

  const getLabelCiudad = () => {
    const ciudadData = activeAddress?.ciudad;
    const ciudadId = ciudadData?.ciudadId || activeAddress?.ciudadId;
    const depId = activeAddress?.departamento_estado?.Id || activeAddress?.departamento_estado?.departamentoId || activeAddress?.depId;

    const depObj = departamentos.find(d => String(d.departamentoId) === String(depId));
    const ciudadObj = depObj?.ciudades?.find((c) => String(c.ciudadId) === String(ciudadId));
    const label = ciudadObj?.nombre_ciudad || ciudadData?.nombre_ciudad || ciudadId;

    return label;
  };

  const getLabelPrefijo = () => {
    const prefijoData = activeAddress?.prefijo;
    const id = prefijoData?.iud || prefijoData?._id || activeAddress?.prefijoId;

    const pre = prefijos.find(p => p.iud === id || p._id === id);
    const label = pre?.prefijoTelefonicoPais || prefijoData?.prefijoTelefonicoPais || id;

    return label;
  };

  return { departamento: getLabelDepartamento(), ciudad: getLabelCiudad(), prefijo: getLabelPrefijo() };
}
