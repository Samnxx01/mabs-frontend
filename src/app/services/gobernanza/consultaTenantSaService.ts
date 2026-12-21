/** Consultas de solo lectura, por tenant SuperAdmin, de lo que hay guardado en Gobernanza. */
import { getCreacionUsuTenantSuperadminFormulario, getPermisosCreacionAdminTenantGlobal3 } from '@/app/services/admin/parametrosGobernanzaService';
import { fetchReglasTenantCached, invalidarReglasCache } from '@/app/services/gobernanza/support/parametrosGobernanzaHydrate';
import { idsPermisoRefsCoinciden, pickArray, toMongoIdQueryParam } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { TenantGlobalFormularioDetalle } from '@/app/services/gobernanza/support/tenantGlobalSelectHelpers';

type Documento = Record<string, unknown>;

/** Configuración del tenant: tipo, rol, dominios y acciones. */
export async function consultarConfiguracionTenantSa(tenantId: string): Promise<TenantGlobalFormularioDetalle> {
  const respuesta = await getCreacionUsuTenantSuperadminFormulario(tenantId);
  if (!respuesta?.data) throw new Error('El servidor no devolvió la configuración del tenant.');
  return respuesta.data as TenantGlobalFormularioDetalle;
}

/** Reglas activas del tenant. Se descarta la caché para mostrar lo último guardado. */
export async function consultarReglasTenantSa(tenantId: string): Promise<Documento[]> {
  invalidarReglasCache();
  const respuesta = await fetchReglasTenantCached({ tenantSuperTenant: tenantId });
  return (pickArray(respuesta, ['data', 'reglas']) as Documento[]).filter((regla) => (
    Array.isArray(regla.generacionTenatGlobales) && regla.generacionTenatGlobales.some((ref) => idsPermisoRefsCoinciden(ref, tenantId))
  ));
}

/** Herencias activas de la rama SuperAdmin; el mismo GET devuelve también las de sus tenants globales y corporativos. */
export async function consultarHerenciasTenantSa(tenantId: string): Promise<Documento[]> {
  const consulta = new URLSearchParams({ tenantSuperTenant: toMongoIdQueryParam(tenantId), incluirSuperAdmin: 'true', soloActivos: 'true' });
  const respuesta = await getPermisosCreacionAdminTenantGlobal3(consulta);
  return (pickArray(respuesta, ['data', 'items', 'herencias']) as Documento[]).filter((herencia) => (
    herencia.fuenteHerencia === 'tenantSuperAdmin' && idsPermisoRefsCoinciden(herencia.tenantSuperTenant, tenantId)
  ));
}
