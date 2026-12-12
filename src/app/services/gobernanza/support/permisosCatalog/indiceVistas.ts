import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import type { DiosRecursoRow } from '@/app/services/gobernanza/support/diosReglaRecursosJerarquia';
import { collectAllNodes, getEntityId, safeAccionEtiqueta, type Accion, type NodoRuta, type Vista } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/**
 * Índice id → vista construido desde las vistas planas y el árbol de rutas. Resuelve tanto el id público como el
 * identificador crudo (`_id`) a la misma vista canónica.
 * @returns el resolvedor por lista de ids y el mapa de ids crudos a vistas canónicas
 */
export function crearIndiceVistas(vistas: Vista[], rutasJerarquia: NodoRuta[], diosRecursosJerarquiaFlat: DiosRecursoRow[]) {
    // rawOID → canonical Vista (iud-keyed) built once per computePermisosCatalog call
    const _vistaById = new Map<string, Vista>(vistas.map((v) => [v.id, v]));
    const _rawOidToVista = new Map<string, Vista>();
    rutasJerarquia.forEach((suite) => {
        const suiteId = getEntityId(suite);
        const suiteRawOid = String(suite?._id || '').trim();
        if (suiteId) {
            const sv: Vista = {
                id: suiteId,
                ...(suiteRawOid && suiteRawOid !== suiteId ? { _id: suiteRawOid } : {}),
                label: String(suite?.name || suite?.path || suiteId),
                path: String(suite?.path || ''),
            };
            if (!_vistaById.has(suiteId))
                _vistaById.set(suiteId, sv);
            if (suiteRawOid && suiteRawOid !== suiteId && !_rawOidToVista.has(suiteRawOid))
                _rawOidToVista.set(suiteRawOid, _vistaById.get(suiteId) ?? sv);
        }
        collectAllNodes(suite.children || []).forEach((node) => {
            const nodeId = getEntityId(node);
            const nodeRawOid = String(node?._id || '').trim();
            if (!nodeId)
                return;
            if (!_vistaById.has(nodeId)) {
                const nv: Vista = {
                    id: nodeId,
                    ...(nodeRawOid && nodeRawOid !== nodeId ? { _id: nodeRawOid } : {}),
                    label: String(node?.name || node?.path || nodeId),
                    path: String(node?.path || ''),
                };
                _vistaById.set(nodeId, nv);
                if (nodeRawOid && nodeRawOid !== nodeId && !_rawOidToVista.has(nodeRawOid))
                    _rawOidToVista.set(nodeRawOid, nv);
            }
            else if (nodeRawOid && nodeRawOid !== nodeId && !_rawOidToVista.has(nodeRawOid)) {
                _rawOidToVista.set(nodeRawOid, _vistaById.get(nodeId)!);
            }
        });
    });
    const resolveVistaCatalogByIds = (ids: string[]): Vista[] => {
        const hierarchyById = new Map<string, Vista>(_vistaById);
        diosRecursosJerarquiaFlat.forEach((r) => {
            const rid = String(r._id || '').trim();
            if (!rid)
                return;
            const canonical = _rawOidToVista.get(rid);
            if (canonical) {
                if (!hierarchyById.has(rid))
                    hierarchyById.set(rid, canonical);
            }
            else if (!hierarchyById.has(rid)) {
                hierarchyById.set(rid, {
                    id: rid,
                    label: String(r.name || r.path || rid),
                    path: String(r.path || ''),
                });
            }
        });
        return ids
            .map((id) => _rawOidToVista.get(id) || hierarchyById.get(id) || { id, label: id, path: '' })
            .filter(Boolean) as Vista[];
    };
    return { resolveVistaCatalogByIds, rawOidToVista: _rawOidToVista };
}

export type IndiceVistas = ReturnType<typeof crearIndiceVistas>;

/** Aplana el árbol de rutas a vistas sin repetir ids (incluye rutas nuevas aún no sincronizadas en `vistas`). */
export function vistasDesdeArbol(rutasJerarquia: NodoRuta[]): Vista[] {
    const seenIds = new Set<string>();
    const allFromTree: Vista[] = [];
        const traverseTree = (nodes: NodoRuta[]) => {
            nodes.forEach((node) => {
                const id = String(node._id || '').trim();
                if (id && !seenIds.has(id)) {
                    seenIds.add(id);
                    allFromTree.push({ id, label: String(node.name || node.path || id), path: String(node.path || '') });
                }
                if (Array.isArray(node.children))
                    traverseTree(node.children);
            });
        };
    traverseTree(rutasJerarquia);
    return allFromTree;
}

/**
 * Convierte las vistas y acciones pobladas de una herencia al formato del catálogo.
 * @param fila documento de herencia
 * @param obtenerId cómo leer el identificador de cada referencia
 */
export function catalogoDeHerencia(fila: unknown, obtenerId: (referencia: unknown) => string): { vistasCatalogo: Vista[]; accionesCatalogo: Accion[] } {
    const vistasCatalogo = comoLista(leerProp(fila, 'vistas'))
        .map((v) => {
        const id = obtenerId(v);
        if (!id)
            return null;
        return { id, label: String(leerProp(v, 'name') || leerProp(v, 'path') || id), path: String(leerProp(v, 'path') || '') };
    })
        .filter(Boolean) as Vista[];
    const accionesCatalogo = comoLista(leerProp(fila, 'acciones'))
        .map((a) => {
        const id = obtenerId(a);
        if (!id)
            return null;
        return { id, label: safeAccionEtiqueta(leerProp(a, 'etiquetas'), String(leerProp(a, 'method') || id)), method: String(leerProp(a, 'method') || '') };
    })
        .filter(Boolean) as Accion[];
    return { vistasCatalogo, accionesCatalogo };
}
