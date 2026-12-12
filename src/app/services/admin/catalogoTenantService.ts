// Servicio HTTP del catálogo dinámico de la vista «Catálogo Tenant» (/api/catalogo-tenant).
import { apiFetch } from '@/app/services/api';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import type {
  CatalogoTenant, EndpointSpec, MetodoCatalogo, SeccionCatalogo,
} from '@/app/types/catalogoTenant';

export type SegmentoCatalogo = 'secciones' | 'endpoints' | 'metodos';

type Fila = Record<string, unknown>;

const aSeccion = ({ codigo, ...resto }: Fila) => ({ id: codigo, ...resto }) as SeccionCatalogo;
const aEndpoint = ({ codigo, seccion, ...resto }: Fila) =>
  ({ id: codigo, section: seccion, ...resto, fields: resto.fields ?? [] }) as unknown as EndpointSpec;

/** Catálogo completo; el servidor incluye inactivos solo si la sesión puede administrarlo. */
export const obtenerCatalogoTenant = async (): Promise<CatalogoTenant> => {
  const response = await apiFetch('/api/catalogo-tenant?todos=true', { method: 'GET' });
  if (!response?.ok || !response.data) throw new Error(response?.msg || 'No se pudo cargar el catálogo.');
  const { secciones = [], endpoints = [], metodos = [], puedeGestionar = false } = response.data;
  return {
    secciones: secciones.map(aSeccion),
    endpoints: endpoints.map(aEndpoint),
    metodos: metodos as MetodoCatalogo[],
    puedeGestionar: Boolean(puedeGestionar),
  };
};

const exigirOk = <T>(response: T): T => {
  if (leerProp(response, 'ok') === false) throw new Error(String(leerProp(response, 'msg') || 'No se pudo guardar el catálogo.'));
  return response;
};

export const crearRegistroCatalogo = async (segmento: SegmentoCatalogo, body: Fila) =>
  exigirOk(await apiFetch(`/api/catalogo-tenant/${segmento}`, { method: 'POST', body }));

export const actualizarRegistroCatalogo = async (segmento: SegmentoCatalogo, codigo: string, body: Fila) =>
  exigirOk(await apiFetch(`/api/catalogo-tenant/${segmento}/${encodeURIComponent(codigo)}`, { method: 'PUT', body }));

export const desactivarRegistroCatalogo = async (segmento: SegmentoCatalogo, codigo: string) =>
  exigirOk(await apiFetch(`/api/catalogo-tenant/${segmento}/${encodeURIComponent(codigo)}`, { method: 'DELETE' }));
