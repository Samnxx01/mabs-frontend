import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Alcance del actor en sesión: SuperAdmin, tenant global o tenant corporativo.
 */
export function crearSelectoresActorPermisos(
    getContext: () => Pick<ContextoSelectoresPermisos, 'tenantGlobalActor'>,
) {
    const actorEsTenantSuperAdmin = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return ejecutar(...args);
    };
    const actorEsTenantGlobalScope = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim()) &&
            !Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return ejecutar(...args);
    };
    const actorEsTenantCorporativoScope = (...args: Parameters<(() => boolean)>) => {
        const { tenantGlobalActor } = getContext();
        const ejecutar = (): boolean => Boolean(String(tenantGlobalActor?.tenantCorporativoId || '').trim()) &&
            !actorEsTenantSuperAdmin() &&
            !actorEsTenantGlobalScope();
        return ejecutar(...args);
    };
    return { actorEsTenantSuperAdmin, actorEsTenantGlobalScope, actorEsTenantCorporativoScope };
}
