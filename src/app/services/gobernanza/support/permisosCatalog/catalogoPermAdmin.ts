import { TENANT_SUPERADMIN_SCOPE_PREFIX } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';
import {
    findReglaPlataformaPorSuperAdmin,
    findReglasPorTenantSuperAdmin,
    isTenantSuperAdminScopeOption,
    normalizePermisoRefId,
    resolveTenantSuperAdminIdForHerenciaSelect,
    type Accion,
    type Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { catalogoDeHerencia, vistasDesdeArbol, type IndiceVistas } from './indiceVistas';
import type { CatalogoPermisos, PermisosCatalogDeps } from './tiposPermisosCatalog';

/** Une vistas/acciones de la fila herencia con las reglas del catálogo (GET listar reglas) del mismo SA/TG,
 * para que rutas nuevas en reglas aparezcan en el árbol sin depender de que el doc herencia ya esté sincronizado. */
function mergeReglasTenantEnCatalogoPermAdmin(deps: PermisosCatalogDeps, indice: IndiceVistas, endpointIdMerge: string, vistasBase: Vista[], accionesBase: Accion[]): CatalogoPermisos {
    const { acciones, ruleCatalog, tenantGlobales, tenantGlobalActor, getFieldValue, resolveTenantGlobalIdFromRule } = deps;
    const { resolveVistaCatalogByIds } = indice;
    const mergeVistas = (a: Vista[], b: Vista[]): Vista[] => {
        const m = new Map<string, Vista>();
        a.forEach((v) => {
            if (v?.id)
                m.set(v.id, v);
        });
        b.forEach((v) => {
            if (v?.id && !m.has(v.id))
                m.set(v.id, v);
        });
        return Array.from(m.values());
    };
    const mergeAccs = (a: Accion[], b: Accion[]): Accion[] => {
        const m = new Map<string, Accion>();
        a.forEach((x) => {
            if (x?.id)
                m.set(x.id, x);
        });
        b.forEach((x) => {
            if (x?.id && !m.has(x.id))
                m.set(x.id, x);
        });
        return Array.from(m.values());
    };
    let vistasOut = vistasBase;
    let accionesOut = accionesBase;
    const tgSel = getFieldValue(endpointIdMerge, 'tenantGlobal').trim();
    if (!tgSel || !Object.keys(ruleCatalog || {}).length) {
        return { vistasCatalogo: vistasOut, accionesCatalogo: accionesOut };
    }
    const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
    const effectiveSa = resolveTenantSuperAdminIdForHerenciaSelect(tgSel, tenantGlobales, jwtSa);
    if (!effectiveSa)
        return { vistasCatalogo: vistasOut, accionesCatalogo: accionesOut };
    let reglas = findReglasPorTenantSuperAdmin(ruleCatalog, effectiveSa).sort((a: any, b: any) => {
        const pa = a?.securityPlatform === true ? 0 : a?.securityPlatform === false ? 1 : 2;
        const pb = b?.securityPlatform === true ? 0 : b?.securityPlatform === false ? 1 : 2;
        return pa - pb;
    });
    const isTsaScope = isTenantSuperAdminScopeOption(tgSel);
    if (!isTsaScope && tgSel) {
        reglas = reglas.filter((r: any) => {
            const tgRule = resolveTenantGlobalIdFromRule(r);
            if (!tgRule)
                return true;
            return tgRule === tgSel;
        });
    }
    if (!reglas.length) {
        const plataforma = findReglaPlataformaPorSuperAdmin(ruleCatalog, effectiveSa);
        if (plataforma)
            reglas = [plataforma];
    }
    const accionByIdMap = new Map(acciones.map((a) => [a.id, a]));
    const vistasExtra: Vista[] = [];
    const accionesExtra: Accion[] = [];
    for (const regla of reglas) {
        const recursoIds = (Array.isArray(regla?.recurso) ? regla.recurso : [])
            .map((v: any) => normalizePermisoRefId(v))
            .filter(Boolean);
        resolveVistaCatalogByIds(recursoIds).forEach((v) => vistasExtra.push(v));
        const accionIds = (Array.isArray(regla?.accionesUsu) ? regla.accionesUsu : [])
            .map((a: any) => normalizePermisoRefId(a))
            .filter(Boolean);
        accionIds.forEach((id: string) => {
            const fromCat = accionByIdMap.get(id);
            accionesExtra.push(fromCat || {
                id,
                label: String(id).slice(-8),
                method: '',
            });
        });
    }
    vistasOut = mergeVistas(vistasOut, vistasExtra);
    accionesOut = mergeAccs(accionesOut, accionesExtra);
    return { vistasCatalogo: vistasOut, accionesCatalogo: accionesOut };
}

/** Catálogo para asignar o actualizar la herencia de un tenant: herencia asociada y, si no hay, reglas del SA/TG. */
export function catalogoPermAdmin(deps: PermisosCatalogDeps, indice: IndiceVistas, endpointId: string): CatalogoPermisos {
    const { vistas, rutasJerarquia, acciones, ruleCatalog, herenciaAsociadaDataByEndpoint, tenantGlobales, tenantGlobalActor, getFieldValue } = deps;
    const { resolveVistaCatalogByIds } = indice;
    const byId = herenciaAsociadaDataByEndpoint[endpointId] || {};
    const selectedHerenciaId = getFieldValue(endpointId, 'herenciaAsociada').trim();
    const row = (selectedHerenciaId ? byId[selectedHerenciaId] : null) ||
        (Object.keys(byId).length ? byId[Object.keys(byId)[0]] : null);
    let vistasCatalogo: Vista[] = [];
    let accionesCatalogo: Accion[] = [];
    if (row) {
        ({ vistasCatalogo, accionesCatalogo } = catalogoDeHerencia(row, normalizePermisoRefId));
    }
    const merged = mergeReglasTenantEnCatalogoPermAdmin(deps, indice, endpointId, vistasCatalogo, accionesCatalogo);
    if (merged.vistasCatalogo.length || merged.accionesCatalogo.length) {
        return merged;
    }
    const tenantGlobalRaw = getFieldValue(endpointId, 'tenantGlobal').trim();
    if (tenantGlobalRaw) {
        const superAdminRefForRegla = (() => {
            if (isTenantSuperAdminScopeOption(tenantGlobalRaw)) {
                return tenantGlobalRaw.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
            }
            const tenantSel = tenantGlobales.find((t) => String(t.id) === tenantGlobalRaw);
            let sa = String(tenantSel?.tenantSuperAdmin || '').trim();
            if (!sa && tenantSel) {
                const parentId = String(tenantSel?.tenantGlobalAdmin || '').trim();
                if (parentId) {
                    const padre = tenantGlobales.find((t) => t.id === parentId);
                    sa = String(padre?.tenantSuperAdmin || '').trim();
                }
            }
            return sa || String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        })();
        if (superAdminRefForRegla) {
            const allVistasFromTree = vistasDesdeArbol(rutasJerarquia);
            const vistasFallback = allVistasFromTree.length ? allVistasFromTree : vistas;
            const reglaDios = findReglaPlataformaPorSuperAdmin(ruleCatalog, superAdminRefForRegla) as any;
            if (reglaDios) {
                const recursoIds = Array.isArray(reglaDios?.recurso)
                    ? reglaDios.recurso.map((v: any) => String(v?._id || v || '').trim()).filter(Boolean)
                    : [];
                const accionIds = Array.isArray(reglaDios?.accionesUsu)
                    ? reglaDios.accionesUsu.map((a: any) => String(a?._id || a || '').trim()).filter(Boolean)
                    : [];
                if (recursoIds.length) {
                    const accionById = new Map(acciones.map((a) => [a.id, a]));
                    const vistasDesdeRegla = resolveVistaCatalogByIds(recursoIds);
                    const accionesDesdeRegla = accionIds.length
                        ? accionIds.map((id: string) => accionById.get(id) || { id, label: id, method: '' })
                        : acciones;
                    return { vistasCatalogo: vistasDesdeRegla, accionesCatalogo: accionesDesdeRegla };
                }
            }
            return { vistasCatalogo: vistasFallback, accionesCatalogo: acciones };
        }
    }
    return { vistasCatalogo: [], accionesCatalogo: [] };
}
