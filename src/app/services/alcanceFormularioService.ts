import { apiFetch } from '@/app/services/api';

/** Contrato comun: tenantId identifica la fila original; propietario es el destino de la escritura. */
export interface AlcanceFormulario {
  tenantPropietarioId?: string;
  tenantIds?: string[];
}
export interface TenantFormularioOpcion { tenantId: string; label: string; esActual?: boolean }
export interface AlcanceFormularioGuardado { tenantId: string; tenantIds: string[]; registrosEncontrados?: number; registrosActualizados?: number; diagnostico?: { criterio?: string; propietariosEvaluados: string[]; origenDatos?: { baseDatos: string; coleccion: string } } }

/** Preferencias persistidas del formulario, independientes de los campos de negocio. */
export async function obtenerAlcanceGuardado(formulario: string): Promise<AlcanceFormularioGuardado | null> {
  const respuesta = await apiFetch(`/api/formularios/${encodeURIComponent(formulario)}/alcance`, { method: 'GET' });
  return respuesta.data;
}
export async function guardarAlcanceGuardado(formulario: string, alcance: AlcanceFormulario): Promise<AlcanceFormularioGuardado> {
  const respuesta = await apiFetch(`/api/formularios/${encodeURIComponent(formulario)}/alcance`, { method: 'PUT', body: alcance });
  return respuesta.data;
}

/** Lee exclusivamente las opciones autorizadas para la sesion actual, sin cache compartida. */
export async function obtenerOpcionesAlcanceFormulario(): Promise<{ tenantId: string; tenants: TenantFormularioOpcion[]; puedeParametrizar: boolean }> {
  const respuesta = await apiFetch('/api/formularios/tenants', { method: 'GET' });
  return respuesta.data;
}
