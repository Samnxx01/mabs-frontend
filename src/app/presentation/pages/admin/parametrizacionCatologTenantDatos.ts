/** Tipos y utilidades de ParametrizacionCatologTenant, separados del componente. */
import type { EndpointSpec } from '@/app/types/catalogoTenant';

export type { HttpMethod, FieldType, EndpointSection, TonoPaleta, FieldSpec, ComportamientoEndpoint, PickerConfig, EndpointSpec, SeccionCatalogo, MetodoCatalogo, CatalogoTenant } from '@/app/types/catalogoTenant';

export type NvlGlobalItem = {
  iud?: string;
  _id?: string;
  nvlGeneracionGlobal?: string;
  /** Cuando viene del listado fusionado NVL padre + config hija */
  configNvlGlobalId?: string | null;
  nvl?: string | number;
  generation_tenant?: string;
  nombre?: string;
  descripcion?: string;
  orden?: number;
  securityPlatform?: boolean;
  secuencia?: number;
  estado?: boolean;
};

export type NvlModalState = {
  nvl: string;
  generation_tenant: string;
  nombre: string;
  descripcion: string;
};

export type NvlListEditState = {
  id: string;
  nvl: string;
  generation_tenant: string;
  nombre: string;
  descripcion: string;
};

export type NvlSequenceState = {
  key: string;
  current: number;
  next: number;
  exists: boolean;
  retryLimit: number;
  totalRegistros: number;
  registros: Array<{
    _id?: string;
    iud?: string;
    nvl?: string | number | null;
    generation_tenant?: string | null;
    nombre?: string | null;
    descripcion?: string | null;
    nvlGeneracionGlobal?: string | null;
    secuencia?: number | null;
    securityPlatform?: boolean;
    estado?: boolean;
    nivelPadreActivo?: boolean;
    nivelPadreFaltante?: boolean;
  }>;
};

export const EMPTY_NVL_MODAL: NvlModalState = {
  nvl: '',
  generation_tenant: '',
  nombre: '',
  descripcion: '',
};

export const EMPTY_NVL_LIST_EDIT: NvlListEditState = {
  id: '',
  nvl: '',
  generation_tenant: '',
  nombre: '',
  descripcion: '',
};

/** Endpoint neutro mientras no hay catálogo cargado. */
export const ENDPOINT_VACIO: EndpointSpec = {
  id: '', section: '', method: 'GET', path: '', title: '', description: '', fields: [],
};

export const parseMaybeJson = (rawValue: string): unknown => {
  const value = rawValue.trim();
  if (!value) return '';
  if (value.startsWith('[') || value.startsWith('{') || value === 'true' || value === 'false') {
    return JSON.parse(value);
  }
  return value;
};
