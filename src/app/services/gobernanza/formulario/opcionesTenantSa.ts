/** Opciones del selector de tenant SuperAdmin para actualizar, desactivar y eliminar. */
import { esRolDiosRecortado } from '@/app/utils/esDios';
import type { SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

export type OpcionTenantSa = {
    id: string;
    label: string;
    meta: { scope: 'tenantSuperAdmin'; propio: boolean };
};

type ActorTenantSa = { tenantSuperAdminId?: unknown; rol?: unknown } | null | undefined;

/** El tenant propio solo se lista para el rol DIOS y queda marcado con `meta.propio`. */
export function opcionesTenantSaActualizables(metas: SaJerarquiaMeta[], actor: ActorTenantSa): OpcionTenantSa[] {
    const propioId = String(actor?.tenantSuperAdminId || '').trim();
    if (!propioId)
        return [];
    const verPropio = esRolDiosRecortado(actor?.rol);
    return metas
        .map((tenant) => ({ tenant, id: String(tenant?.id || '').trim() }))
        .filter(({ id }) => Boolean(id && (verPropio || id !== propioId)))
        .map(({ tenant, id }) => ({
            id,
            label: String(tenant.label || '').trim() ||
                `${tenant.codigoJerarquia || 'SA'}${tenant.rolNombre ? ` · ${tenant.rolNombre}` : ''}${tenant.coporativoNombre ? ` · ${tenant.coporativoNombre}` : ''}`,
            meta: { scope: 'tenantSuperAdmin' as const, propio: id === propioId },
        }));
}

/** Desactivar y eliminar nunca ofrecen el tenant propio. */
export function opcionesTenantSaParaEndpoint<O extends { meta?: { propio?: boolean } }>(opciones: O[], endpointId: string): O[] {
    return endpointId === 'tenant-actualizar-global' ? opciones : opciones.filter((opcion) => !opcion.meta?.propio);
}
