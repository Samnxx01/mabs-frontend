import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import {
    findReglaPlataformaPorSuperAdmin,
    normalizePermisoRefId,
    safeAccionEtiqueta,
    type Accion,
    type Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { vistasDesdeArbol, type IndiceVistas } from './indiceVistas';
import type { CatalogoPermisos, PermisosCatalogDeps } from './tiposPermisosCatalog';

/** Catálogo para `tenant-crear-global-reglas`: reglas del padre, herencias de la rama o la regla de plataforma. */
export function catalogoCrearReglas(deps: PermisosCatalogDeps, indice: IndiceVistas, endpointId: string): CatalogoPermisos {
    const { vistas, rutasJerarquia, acciones, ruleCatalog, herenciasUsuario, tenantGlobales, tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales, resolveTenantGlobalIdFromRule, resolveTenantGlobalParaReglasEndpoint, saJerarquiaConCorporativo, scopeJwtSaAlcanceJerarquiaValidado } = deps;
    const { resolveVistaCatalogByIds } = indice;
    // Derivar vistas desde rutasJerarquia para incluir rutas nuevas no sincronizadas aún en `vistas`
    const allVistasFromTree = vistasDesdeArbol(rutasJerarquia);
    const vistasFallback = allVistasFromTree.length ? allVistasFromTree : vistas;
    const tenantGlobalRaw = resolveTenantGlobalParaReglasEndpoint(endpointId);
    if (!tenantGlobalRaw)
        return { vistasCatalogo: [], accionesCatalogo: [] };
    let superAdminRef = '';
    const tenantSel = tenantGlobales.find((t) => t.id === tenantGlobalRaw);
    superAdminRef = String(tenantSel?.tenantSuperAdmin || '').trim();
    if (!superAdminRef) {
        const parentTenantId = String(tenantSel?.tenantGlobalAdmin || '').trim();
        if (parentTenantId) {
            const tenantPadre = tenantGlobales.find((t) => t.id === parentTenantId);
            superAdminRef = String(tenantPadre?.tenantSuperAdmin || '').trim();
        }
    }
    if (!superAdminRef) {
        superAdminRef = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
    }
    if (!superAdminRef)
        return { vistasCatalogo: vistasFallback, accionesCatalogo: acciones };
    const tenantPadreId = String(tenantSel?.tenantGlobalAdmin || '').trim();
    const reglasTenant = tenantPadreId
        ? Object.keys(ruleCatalog)
            .filter((ruleId) => resolveTenantGlobalIdFromRule(ruleCatalog[ruleId]) === tenantPadreId)
            .map((ruleId) => ({ id: ruleId, label: ruleId }))
        : [];
    if (reglasTenant.length) {
        const accionByIdMerged = new Map(acciones.map((a) => [a.id, a]));
        const vistaMer = new Map<string, Vista>();
        const accMer = new Map<string, Accion>();
        for (const opt of reglasTenant) {
            const regla = ruleCatalog[opt.id];
            if (!regla)
                continue;
            const recursoIds = comoLista(leerProp(regla, 'recurso'))
                .map((v) => normalizePermisoRefId(v))
                .filter(Boolean);
            resolveVistaCatalogByIds(recursoIds).forEach((v) => vistaMer.set(v.id, v));
            comoLista(leerProp(regla, 'accionesUsu'))
                .map((a) => ({ ref: a, id: normalizePermisoRefId(a) }))
                .filter((item) => item.id)
                .forEach(({ ref, id }) => {
                const accionCatalogo = accionByIdMerged.get(id);
                accMer.set(id, accionCatalogo || {
                    id,
                    label: safeAccionEtiqueta(leerProp(ref, 'etiquetas'), String(leerProp(ref, 'method') || id)),
                    method: String(leerProp(ref, 'method') || ''),
                });
            });
        }
        if (vistaMer.size) {
            return {
                vistasCatalogo: Array.from(vistaMer.values()),
                accionesCatalogo: accMer.size ? Array.from(accMer.values()) : acciones,
            };
        }
    }
    // Si el tenant todavía no tiene una regla propia, su techo sigue siendo la
    // herencia activa del padre de la rama. Esta fuente no debe descartarse:
    // tenantSuperTenant/herencia puede contener las vistas parametrizadas aun
    // cuando no exista una regla `view` materializada para el tenantGlobal.
    const normalizarId = (value: unknown): string => String(leerProp(value, '_id') || value || '').trim();
    const jwtSuperAdminId = normalizarId(tenantGlobalActor?.tenantSuperAdminId);
    const excepcionModoLibreJwtValidada = Boolean(!saJerarquiaConCorporativo &&
        scopeJwtSaAlcanceJerarquiaValidado &&
        jwtSuperAdminId &&
        superAdminRef === jwtSuperAdminId);
    const herenciasPadre = excepcionModoLibreJwtValidada
        ? herenciasUsuario.filter((herencia) => {
            if (!herencia || leerProp(herencia, 'estado') === false)
                return false;
            const herenciaSa = normalizarId(leerProp(herencia, 'tenantSuperTenant') || leerProp(herencia, 'tenantSuperAdmin'));
            return herenciaSa === jwtSuperAdminId;
        })
        : [];
    if (herenciasPadre.length) {
        const vistaMer = new Map<string, Vista>();
        const accMer = new Map<string, Accion>();
        const accionById = new Map(acciones.map((accion) => [accion.id, accion]));
        herenciasPadre.forEach((herencia) => {
            const vistaIds = comoLista(leerProp(herencia, 'vistas'))
                .map((vista) => normalizePermisoRefId(vista))
                .filter(Boolean);
            resolveVistaCatalogByIds(vistaIds).forEach((vista) => vistaMer.set(vista.id, vista));
            comoLista(leerProp(herencia, 'acciones'))
                .map((accion) => ({ ref: accion, id: normalizePermisoRefId(accion) }))
                .filter((item) => item.id)
                .forEach(({ ref, id }) => {
                const accionCatalogo = accionById.get(id);
                accMer.set(id, accionCatalogo || {
                    id,
                    label: safeAccionEtiqueta(leerProp(ref, 'etiquetas'), String(leerProp(ref, 'method') || id)),
                    method: String(leerProp(ref, 'method') || ''),
                });
            });
        });
        if (vistaMer.size) {
            return {
                vistasCatalogo: Array.from(vistaMer.values()),
                accionesCatalogo: accMer.size ? Array.from(accMer.values()) : acciones,
            };
        }
    }
    if (tenantPadreId || !permiteReglaDiosEnActualizarReglasGlobales(superAdminRef)) {
        return { vistasCatalogo: [], accionesCatalogo: [] };
    }
    const reglaDios = findReglaPlataformaPorSuperAdmin(ruleCatalog, superAdminRef);
    if (!reglaDios)
        return { vistasCatalogo: [], accionesCatalogo: [] };
    const recursoIds = comoLista(leerProp(reglaDios, 'recurso')).map((v) => String(leerProp(v, '_id') || v || '').trim()).filter(Boolean);
    const accionIds = comoLista(leerProp(reglaDios, 'accionesUsu')).map((a) => String(leerProp(a, '_id') || a || '').trim()).filter(Boolean);
    if (!recursoIds.length)
        return { vistasCatalogo: [], accionesCatalogo: [] };
    const accionById = new Map(acciones.map((a) => [a.id, a]));
    const vistasDesdeRegla = resolveVistaCatalogByIds(recursoIds);
    const accionesDesdeRegla = accionIds.length
        ? accionIds.map((id: string) => accionById.get(id) || { id, label: id, method: '' })
        : acciones;
    return {
        vistasCatalogo: vistasDesdeRegla,
        accionesCatalogo: accionesDesdeRegla,
    };
}
