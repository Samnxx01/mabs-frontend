import { apiFetch } from '@/app/services/api';

/** Contrato comun: tenantId identifica la fila original; propietario es el destino de la escritura. */
export interface AlcanceFormulario {
  tenantPropietarioId?: string;
  tenantIds?: string[];
}
export interface TenantFormularioOpcion { tenantId: string; label: string; esActual?: boolean }

/** Lee exclusivamente las opciones autorizadas para la sesion actual, sin cache compartida. */
export async function obtenerOpcionesAlcanceFormulario(): Promise<{ tenantId: string; tenants: TenantFormularioOpcion[]; puedeParametrizar: boolean }> {
  const respuesta = await apiFetch('/api/formularios/tenants', { method: 'GET' });
  return respuesta.data;
}
