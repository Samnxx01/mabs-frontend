import { findReglaPlataformaPorSuperAdmin, type CatalogSelection } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Regla que actúa como techo de una asignación por usuario y recorte de la selección a ese techo.
 */
export function crearSelectoresTechoRegla(
    getContext: () => Pick<ContextoSelectoresPermisos, 'getFieldValue' | 'ruleCatalog' | 'herenciasUsuario' | 'tenantGlobalActor' | 'tenantGlobales'>,
    deps: { actorEsTenantGlobalScope: () => boolean },
) {
    const { actorEsTenantGlobalScope } = deps;
    const resolveReglaTechoPermUsuario = (...args: Parameters<((endpointId: string) => Record<string, unknown> | null)>) => {
        const { getFieldValue, ruleCatalog, herenciasUsuario, tenantGlobalActor } = getContext();
        const ejecutar = (endpointId: string): Record<string, unknown> | null => {
            const selectedHeredaGlobal = getFieldValue(endpointId, 'heredaGlobal').trim();
            if (selectedHeredaGlobal && ruleCatalog[selectedHeredaGlobal]) {
                return ruleCatalog[selectedHeredaGlobal];
            }
            const herencia = selectedHeredaGlobal
                ? herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === selectedHeredaGlobal)
                : null;
            const ruleRef = String(herencia?.heredaGlobal?._id || herencia?.heredaGlobal || '').trim();
            if (ruleRef && ruleCatalog[ruleRef])
                return ruleCatalog[ruleRef];
            const tgScope = actorEsTenantGlobalScope()
                ? String(tenantGlobalActor?.tenantGlobalId || '').trim()
                : getFieldValue(endpointId, 'tenantGlobalScope').trim();
            const reglaId = resolverReglaParametrizadaParaTenantGlobal(tgScope);
            return reglaId && ruleCatalog[reglaId] ? ruleCatalog[reglaId] : null;
        };
        return ejecutar(...args);
    };
    const recortarSeleccionAlTechoRegla = (...args: Parameters<((endpointId: string, vistas: string[], acciones: string[]) => CatalogSelection)>) => {
        const ejecutar = (endpointId: string, vistas: string[], acciones: string[]): CatalogSelection => {
            if (endpointId !== 'perm-usuario-tenant-global') {
                return { vistas, acciones };
            }
            const rule = resolveReglaTechoPermUsuario(endpointId);
            if (!rule)
                return { vistas, acciones };
            const getId = (value: unknown): string => String((value as {
                _id?: string;
                iud?: string;
            })?._id || (value as {
                iud?: string;
            })?.iud || value || '').trim();
            const techoVistas = new Set((Array.isArray(rule?.recurso) ? rule.recurso : []).map((v) => getId(v)).filter(Boolean));
            const techoAcciones = new Set((Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : []).map((a) => getId(a)).filter(Boolean));
            return {
                vistas: vistas.filter((id) => techoVistas.has(id)),
                acciones: acciones.filter((id) => techoAcciones.has(id)),
            };
        };
        return ejecutar(...args);
    };
    const resolverReglaParametrizadaParaTenantGlobal = (...args: Parameters<((tgId: string) => string | null)>) => {
        const { tenantGlobales, tenantGlobalActor, ruleCatalog } = getContext();
        const ejecutar = (tgId: string): string | null => {
            const tg = String(tgId || '').trim();
            if (!tg)
                return null;
            const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
            const tgRolNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim().toUpperCase() : '';
            const saId = String(tgInfo?.tenantSuperAdmin || tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (saId) {
                const reglaSa = findReglaPlataformaPorSuperAdmin(ruleCatalog, saId);
                if (reglaSa) {
                    const entry = Object.entries(ruleCatalog).find(([, rule]) => rule === reglaSa);
                    if (entry?.[0])
                        return entry[0];
                    const rid = String(reglaSa?._id || reglaSa?.iud || '').trim();
                    if (rid)
                        return rid;
                }
            }
            for (const [reglaId, rule] of Object.entries(ruleCatalog)) {
                const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                const coincide = nvlRoles.some((x: any) => {
                    const xId = String(x?._id || x?.iud || x || '').trim();
                    const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                    return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                });
                if (coincide)
                    return reglaId;
            }
            return null;
        };
        return ejecutar(...args);
    };
    return { resolveReglaTechoPermUsuario, recortarSeleccionAlTechoRegla, resolverReglaParametrizadaParaTenantGlobal };
}
