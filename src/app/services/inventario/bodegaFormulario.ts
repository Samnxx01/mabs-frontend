/** Forma y transiciones puras del formulario de bodegas de inventario. */
export type BodegaFormState = {
  nombre: string;
  descripcion: string;
  depId: string;
  ciudadId: string;
  municipiosExtra: string[];
  estado: boolean;
};

export type GeoDepartamentoRow = {
  departamentoId: string;
  nombre_Departamento?: string;
  nombre_departamento?: string;
  nombre_Dapartamento?: string;
  ciudades?: Array<{ ciudadId: string; nombre_ciudad: string }>;
};

export type CiudadRow = {
  ciudadId: string;
  nombre_ciudad: string;
};

const EMPTY_BODEGA_FORM: BodegaFormState = {
  nombre: '',
  descripcion: '',
  depId: '',
  ciudadId: '',
  municipiosExtra: [],
  estado: true,
};

/** Completa un formulario parcial con los valores vacíos y garantiza la lista de municipios. */
export const normalizeBodegaForm = (form?: Partial<BodegaFormState> | null): BodegaFormState => ({
  ...EMPTY_BODEGA_FORM,
  ...(form ?? {}),
  municipiosExtra: Array.isArray(form?.municipiosExtra) ? form.municipiosExtra : [],
});

/** Nombre visible del departamento; tolera las distintas grafías que llegan del catálogo. */
export const getDepartamentoNombre = (departamento: GeoDepartamentoRow, nombres: Record<string, string>): string =>
  nombres[String(departamento.departamentoId)] ??
  departamento.nombre_departamento ??
  departamento.nombre_Dapartamento ??
  departamento.nombre_Departamento ??
  String(departamento.departamentoId);

/** Cambia de departamento limpiando la ciudad y los municipios de cobertura. */
export const conDepartamento = (form: Partial<BodegaFormState>, depId: string): BodegaFormState => ({
  ...normalizeBodegaForm(form),
  depId,
  ciudadId: '',
  municipiosExtra: [],
});

/** Cambia la ciudad cabecera conservando solo los municipios que existen en la lista de ciudades. */
export const conCiudad = (form: Partial<BodegaFormState>, ciudadId: string, ciudades: CiudadRow[]): BodegaFormState => {
  const normalized = normalizeBodegaForm(form);
  return {
    ...normalized,
    ciudadId,
    municipiosExtra: normalized.municipiosExtra.filter((id) =>
      ciudades.some((c) => String(c.ciudadId) === String(id))
    ),
  };
};

/** Marca o desmarca un municipio de cobertura sin duplicarlo. */
export const conMunicipioExtra = (form: Partial<BodegaFormState>, ciudadId: string, marcado: boolean): BodegaFormState => {
  const normalized = normalizeBodegaForm(form);
  if (marcado) {
    if (normalized.municipiosExtra.some((id) => String(id) === String(ciudadId))) return normalized;
    return { ...normalized, municipiosExtra: [...normalized.municipiosExtra, String(ciudadId)] };
  }
  return {
    ...normalized,
    municipiosExtra: normalized.municipiosExtra.filter((id) => String(id) !== String(ciudadId)),
  };
};
