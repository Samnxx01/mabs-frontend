import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import {
    collectGobernanzaRefIds,
    extractPermisoRefIds,
    idsPermisoRefsCoinciden,
    normalizePermisoRefId,
    vistaIdEnCounterFormularioSubformulario,
    type Accion,
    type Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { IndiceVistas } from './indiceVistas';
import type { CatalogoPermisos, PermisosCatalogDeps } from './tiposPermisosCatalog';

/** Catálogo para `tenant-actualizar-global-reglas`: la regla, su delta y el techo de la jerarquía del SA. */
export function catalogoActualizarReglas(
    deps: PermisosCatalogDeps,
    indice: IndiceVistas,
    endpointId: string,
    ruleIdOverride?: string,
    deltaOverride?: unknown,
): CatalogoPermisos {
    const { diosRecursosJerarquiaFlat, acciones, ruleCatalog, deltaByEndpoint, loadingDeltaByEndpoint, getFieldValue, consultaReglasGlobalesRamaCorporativo, findReglaTechoJerarquiaSa, resolveSaParaReglasGlobalesEndpoint } = deps;
    const { resolveVistaCatalogByIds, rawOidToVista: _rawOidToVista } = indice;
    const ruleId = String(ruleIdOverride || getFieldValue(endpointId, 'x-regla-id')).trim();
    if (!ruleId) {
        return { vistasCatalogo: [], accionesCatalogo: [] };
    }
    const rule = ruleCatalog[ruleId] || null;
    const delta = deltaOverride ?? deltaByEndpoint[endpointId];
    const saSel = resolveSaParaReglasGlobalesEndpoint(endpointId);
    const reglaTecho = saSel ? findReglaTechoJerarquiaSa(saSel) : null;
    const recursoFuente = [
        ...comoLista(leerProp(rule, 'recurso')),
        ...comoLista(leerProp(delta, 'reglaActual', 'recurso')),
    ];
    const accionesFuente = [
        ...comoLista(leerProp(rule, 'accionesUsu')),
        ...comoLista(leerProp(delta, 'reglaActual', 'accionesUsu')),
    ];
    const accionByIdMap = new Map<string, Accion>();
    acciones.forEach((a) => {
        accionByIdMap.set(a.id, a);
        collectGobernanzaRefIds(a).forEach((alt) => {
            if (!accionByIdMap.has(alt))
                accionByIdMap.set(alt, a);
        });
    });
    const vistasDesdeReglaDoc: Vista[] = [];
    const vistaMer = new Map<string, Vista>();
    recursoFuente.forEach((v) => {
        const id = normalizePermisoRefId(v);
        if (!id)
            return;
        const fromTree = resolveVistaCatalogByIds([id])[0];
        const row = fromTree ||
            ({
                id,
                label: String(leerProp(v, 'name') || leerProp(v, 'path') || leerProp(v, 'label') || id),
                path: String(leerProp(v, 'path') || ''),
            } as Vista);
        if (!vistaMer.has(row.id))
            vistaMer.set(row.id, row);
    });
    extractPermisoRefIds(recursoFuente).forEach((id) => {
        if (vistaMer.has(id))
            return;
        const fromTree = resolveVistaCatalogByIds([id])[0];
        if (fromTree && !vistaMer.has(fromTree.id))
            vistaMer.set(fromTree.id, fromTree);
    });
    vistasDesdeReglaDoc.push(...vistaMer.values());
    const accionesDesdeReglaDoc: Accion[] = [];
    const accMer = new Map<string, Accion>();
    accionesFuente.forEach((a) => {
        const id = normalizePermisoRefId(a);
        if (!id)
            return;
        const fromCat = accionByIdMap.get(id);
        const labelRaw = String(leerProp(a, 'etiquetas') || leerProp(a, 'method') || leerProp(a, 'nombre') || leerProp(a, 'label') || '').trim();
        const row = fromCat ||
            ({
                id,
                label: labelRaw && labelRaw !== '[object Object]' ? labelRaw : id,
                method: String(leerProp(a, 'method') || ''),
            } as Accion);
        if (!accMer.has(row.id))
            accMer.set(row.id, row);
    });
    extractPermisoRefIds(accionesFuente).forEach((id) => {
        if (accMer.has(id))
            return;
        const fromCat = accionByIdMap.get(id);
        if (fromCat)
            accMer.set(fromCat.id, fromCat);
    });
    accionesDesdeReglaDoc.push(...accMer.values());
    const counterFormIds = new Set<string>(diosRecursosJerarquiaFlat.flatMap((r) => {
        const rid = String(r._id || '').trim();
        if (!rid)
            return [];
        const canonical = _rawOidToVista.get(rid);
        return canonical && canonical.id !== rid ? [rid, canonical.id] : [rid];
    }));
    const idsVistasReglaHijo = new Set(vistasDesdeReglaDoc.map((v) => v.id));
    const aplicarTechoJerarquia = (result: {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    }) => {
        if (consultaReglasGlobalesRamaCorporativo(endpointId))
            return result;
        if (!reglaTecho)
            return result;
        const vistaMerTecho = new Map(result.vistasCatalogo.map((v) => [v.id, v]));
        const accMerTecho = new Map(result.accionesCatalogo.map((a) => [a.id, a]));
        comoLista(leerProp(reglaTecho, 'recurso')).forEach((v) => {
            const id = normalizePermisoRefId(v);
            if (!id)
                return;
            const fromTree = resolveVistaCatalogByIds([id])[0];
            const canonId = fromTree?.id || id;
            if (vistaMerTecho.has(canonId) || idsVistasReglaHijo.has(canonId))
                return;
            if (canonId !== id && (vistaMerTecho.has(id) || idsVistasReglaHijo.has(id)))
                return;
            if (!vistaIdEnCounterFormularioSubformulario(canonId, counterFormIds) &&
                !vistaIdEnCounterFormularioSubformulario(id, counterFormIds))
                return;
            const fromCounter = diosRecursosJerarquiaFlat.find((r) => String(r._id || '').trim() === id || idsPermisoRefsCoinciden(r._id, id));
            vistaMerTecho.set(canonId, fromTree ||
                ({
                    id: canonId,
                    label: String(fromCounter?.name || leerProp(v, 'name') || leerProp(v, 'path') || leerProp(v, 'label') || canonId),
                    path: String(fromCounter?.path || leerProp(v, 'path') || ''),
                } as Vista));
        });
        comoLista(leerProp(reglaTecho, 'accionesUsu')).forEach((a) => {
            const id = normalizePermisoRefId(a);
            if (!id || accMerTecho.has(id))
                return;
            const fromCat = accionByIdMap.get(id);
            const labelRaw = String(leerProp(a, 'etiquetas') || leerProp(a, 'method') || leerProp(a, 'nombre') || leerProp(a, 'label') || '').trim();
            accMerTecho.set(id, fromCat ||
                ({
                    id,
                    label: labelRaw && labelRaw !== '[object Object]' ? labelRaw : id,
                    method: String(leerProp(a, 'method') || ''),
                } as Accion));
        });
        return {
            vistasCatalogo: Array.from(vistaMerTecho.values()),
            accionesCatalogo: accMerTecho.size
                ? Array.from(accMerTecho.values())
                : result.accionesCatalogo,
        };
    };
    if (delta) {
        const vistasDelta: Vista[] = comoLista(leerProp(delta, 'vistasFaltantes'))
            .map((v) => {
            const id = normalizePermisoRefId(v);
            return {
                id,
                label: String(leerProp(v, 'name') || leerProp(v, 'path') || id || ''),
                path: String(leerProp(v, 'path') || ''),
            };
        })
            .filter((v: Vista) => v.id &&
            (counterFormIds.size === 0 || vistaIdEnCounterFormularioSubformulario(v.id, counterFormIds)));
        const accionesDelta: Accion[] = comoLista(leerProp(delta, 'accionesFaltantes'))
            .map((a) => {
            const id = normalizePermisoRefId(a);
            const labelRaw = String(leerProp(a, 'etiquetas') || leerProp(a, 'method') || leerProp(a, 'nombre') || '').trim();
            return {
                id,
                label: labelRaw && labelRaw !== '[object Object]' ? labelRaw : id,
                method: String(leerProp(a, 'method') || ''),
            };
        })
            .filter((a: Accion) => a.id);
        const vistaMerDelta = new Map<string, Vista>();
        vistasDesdeReglaDoc.forEach((v) => vistaMerDelta.set(v.id, v));
        vistasDelta.forEach((v) => {
            if (v.id && !vistaMerDelta.has(v.id))
                vistaMerDelta.set(v.id, v);
        });
        const accMerDelta = new Map<string, Accion>();
        accionesDesdeReglaDoc.forEach((a) => accMerDelta.set(a.id, a));
        accionesDelta.forEach((a) => {
            if (a.id && !accMerDelta.has(a.id))
                accMerDelta.set(a.id, a);
        });
        const vistasMerged = Array.from(vistaMerDelta.values());
        const accionesMerged = Array.from(accMerDelta.values());
        return aplicarTechoJerarquia({
            vistasCatalogo: vistasMerged,
            accionesCatalogo: accionesMerged.length ? accionesMerged : accionesDesdeReglaDoc,
        });
    }
    if (loadingDeltaByEndpoint[endpointId] && ruleId) {
        if (vistasDesdeReglaDoc.length) {
            return aplicarTechoJerarquia({
                vistasCatalogo: vistasDesdeReglaDoc,
                accionesCatalogo: accionesDesdeReglaDoc.length ? accionesDesdeReglaDoc : acciones,
            });
        }
        return { vistasCatalogo: [], accionesCatalogo: [] };
    }
    if (ruleId && (vistasDesdeReglaDoc.length || accionesDesdeReglaDoc.length)) {
        return aplicarTechoJerarquia({
            vistasCatalogo: vistasDesdeReglaDoc,
            accionesCatalogo: accionesDesdeReglaDoc.length ? accionesDesdeReglaDoc : acciones,
        });
    }
    return { vistasCatalogo: [], accionesCatalogo: [] };
}
