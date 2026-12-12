import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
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
                return ruleCatalog[selectedHeredaGlobal] as Record<string, unknown>;
            }
            const herencia = selectedHeredaGlobal
                ? herenciasUsuario.find((h) => String(leerProp(h, 'iud') || leerProp(h, '_id') || '').trim() === selectedHeredaGlobal)
                : null;
            const ruleRef = String(leerProp(herencia, 'heredaGlobal', '_id') || leerProp(herencia, 'heredaGlobal') || '').trim();
            if (ruleRef && ruleCatalog[ruleRef])
                return ruleCatalog[ruleRef] as Record<string, unknown>;
            const tgScope = actorEsTenantGlobalScope()
                ? String(tenantGlobalActor?.tenantGlobalId || '').trim()
                : getFieldValue(endpointId, 'tenantGlobalScope').trim();
            const reglaId = resolverReglaParametrizadaParaTenantGlobal(tgScope);
            return reglaId && ruleCatalog[reglaId] ? ruleCatalog[reglaId] as Record<string, unknown> : null;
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
                    const rid = String(leerProp(reglaSa, '_id') || leerProp(reglaSa, 'iud') || '').trim();
                    if (rid)
                        return rid;
                }
            }
            for (const [reglaId, rule] of Object.entries(ruleCatalog)) {
                const nvlRoles = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'));
                const coincide = nvlRoles.some((x) => {
                    const xId = String(leerProp(x, '_id') || leerProp(x, 'iud') || x || '').trim();
                    const xRol = String(leerProp(x, 'rolesMabs', 'rol') || leerProp(comoLista(leerProp(x, 'rolesMabs'))[0], 'rol') || '').trim().toUpperCase();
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
