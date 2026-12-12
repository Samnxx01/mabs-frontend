/**
 * Cifras y filas de la regla de plataforma/SA en «crear/actualizar reglas DIOS», movidas tal cual desde
 * GobernanzaFormFieldsInner (§ Componentes sin lógica): techo del padre, tabla de recursos, árbol y acciones.
 */
import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import { esRolDiosRecortado } from '@/app/utils/esDios';
import { esActorDiosRaizPorAlgunaFila } from '@/app/services/gobernanza/reglasRolDios';
import { gobernanzaEntityId } from '@/app/services/gobernanza/support/gobernanzaEntityId';
import {
  formatDiosRecursoJerarquiaTipo,
  type DiosRecursoRow,
  type DiosRecursoSuiteJerarquia,
} from '@/app/services/gobernanza/support/diosReglaRecursosJerarquia';
import {
  buildVistaLocationMap,
  collectAllNodes,
  collectFormularioLikeNodes,
  findReglaPlataformaPorSuperAdmin,
  getTipoNodoLabel,
  type Accion,
  type NodoRuta,
  type Vista,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Entradas tomadas del contexto de la pantalla; los nombres coinciden con los del contexto. */
export type EntradaTablaReglaDios = {
  endpoint: EndpointSpec;
  tenantGlobalActor: { rol?: unknown; tenantSuperAdminId?: string | null };
  getDiosReglaTenantsSel: (endpointId: string) => string[];
  getFieldValue: (endpointId: string, fieldName: string) => string;
  ruleCatalog: Record<string, unknown>;
  jerarquiaSaCounters: Array<{ tenantSuperAdminId?: unknown; codigoPadre?: unknown }>;
  modoSoloLecturaReglasDios: (endpoint: EndpointSpec) => boolean;
  esJwtSoloTenantSuperAdmin: boolean;
  saJerarquiaConCorporativo: boolean;
  rutasJerarquia: NodoRuta[];
  diosRecursosJerarquiaFlat: DiosRecursoRow[];
  diosRecursosByFormId: Record<string, DiosRecursoRow>;
  vistas: Vista[];
  diosReglaRecursosSeleccion: Record<string, string[]>;
  diosRecursosJerarquiaTree: DiosRecursoSuiteJerarquia[];
  acciones: Accion[];
};

export function calcularTablaReglaDios({
  endpoint,
  tenantGlobalActor,
  getDiosReglaTenantsSel,
  getFieldValue,
  ruleCatalog,
  jerarquiaSaCounters,
  modoSoloLecturaReglasDios,
  esJwtSoloTenantSuperAdmin,
  saJerarquiaConCorporativo,
  rutasJerarquia,
  diosRecursosJerarquiaFlat,
  diosRecursosByFormId,
  vistas,
  diosReglaRecursosSeleccion,
  diosRecursosJerarquiaTree,
  acciones,
}: EntradaTablaReglaDios) {
  const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
  const tenantsMarcados = getDiosReglaTenantsSel(endpoint.id);
  const effectiveSaParaRegla = tenantsMarcados[0] || getFieldValue(endpoint.id, 'tenantSuperAdmin').trim() || jwtSa;
  const reglaDiosJerarquia: unknown = findReglaPlataformaPorSuperAdmin(ruleCatalog, effectiveSaParaRegla);
  // Techo del padre: quien no es DIOS raíz parametriza solo dentro de la regla que él mismo tiene en su
  // alcance (la de su tenant SA), no de todo el catálogo.
  const actorEsDiosRaizTecho =
    esActorDiosRaizPorAlgunaFila(tenantGlobalActor?.rol, jerarquiaSaCounters, jwtSa);
  const reglaTechoActor: unknown = endpoint.id === 'tenant-crear-dios-reglas' && !actorEsDiosRaizTecho && jwtSa
    ? findReglaPlataformaPorSuperAdmin(ruleCatalog, jwtSa)
    : null;
  const reglaTecho = reglaTechoActor ?? reglaDiosJerarquia;
  const recursoIdSet = new Set(
    comoLista(leerProp(reglaTecho, 'recurso'))
      .map((v) => gobernanzaEntityId(v))
      .filter(Boolean)
  );
  const accionReglaIdSet = new Set(
    comoLista(leerProp(reglaTecho, 'accionesUsu'))
      .map((a) => gobernanzaEntityId(a))
      .filter(Boolean)
  );
  const acotarPorRegla =
    (modoSoloLecturaReglasDios(endpoint) || Boolean(reglaTechoActor)) && recursoIdSet.size > 0;
  const soloLecturaDios = modoSoloLecturaReglasDios(endpoint);
  const etiquetaReglaRol = esRolDiosRecortado(tenantGlobalActor?.rol) ? 'DIOS' : 'SA';
  const mostrarTablaRutasArbolDios =
    (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
    ((esJwtSoloTenantSuperAdmin && !saJerarquiaConCorporativo) || Boolean(reglaTechoActor));
  const nodes = collectAllNodes(rutasJerarquia);
  const nodeById = new Map<string, unknown>();
  nodes.forEach((n) => {
    const id = String(leerProp(n, '_id') || '').trim();
    if (id) nodeById.set(id, n);
  });
  type DiosRow = { _id: string; name: string; path: string; tipo: string; accionesText: string };
  const accionesTextFromNode = (n: unknown): string => {
    const accionesNodo = leerProp(n, 'acciones');
    if (!n || !Array.isArray(accionesNodo)) return '—';
    const joined = (accionesNodo as unknown[])
      .map((a) => String(leerProp(a, 'etiquetas') || leerProp(a, 'method') || leerProp(a, '_id') || '').trim())
      .filter(Boolean)
      .join(', ');
    return joined || '—';
  };
  const counterSource = diosRecursosJerarquiaFlat.length > 0;
  const locMapCounter = buildVistaLocationMap(rutasJerarquia);

  const buildRowFromCounter = (r: DiosRecursoRow): DiosRow => ({
    _id: r._id,
    name: r.name,
    path: r.path || '—',
    tipo: formatDiosRecursoJerarquiaTipo(r),
    accionesText: accionesTextFromNode(nodeById.get(r._id)),
  });

  let catalogRows: DiosRow[] = counterSource
    ? diosRecursosJerarquiaFlat.map(buildRowFromCounter)
    : collectFormularioLikeNodes(rutasJerarquia).map((n: unknown) => {
      const id = String(leerProp(n, '_id') || '').trim();
      const loc = locMapCounter.byId.get(id);
      return {
        _id: id,
        name: String(leerProp(n, 'name') || '—'),
        path: String(leerProp(n, 'path') || '—'),
        tipo: loc
          ? `${loc.suiteName || '—'} · ${loc.moduloName || 'Directo'}`
          : getTipoNodoLabel(n) || '—',
        accionesText: accionesTextFromNode(n),
      };
    });

  if (!catalogRows.length && vistas.length) {
    catalogRows = vistas.map((v) => ({
      _id: v.id,
      name: v.label,
      path: v.path || '—',
      tipo: '—',
      accionesText: 'Ver catálogo global de acciones abajo',
    }));
  }

  if (acotarPorRegla) {
    catalogRows = catalogRows.filter((row) => recursoIdSet.has(String(row._id || '').trim()));
  }
  const recursosReglaArr = comoLista(leerProp(reglaTecho, 'recurso'));
  const rowsFromGet: DiosRow[] = recursosReglaArr
    .map((v) => {
      const id = gobernanzaEntityId(v);
      if (!id) return null;
      const counterMeta = diosRecursosByFormId[id];
      const n = nodeById.get(id);
      return {
        _id: id,
        name: counterMeta?.name || (n ? String(leerProp(n, 'name') || '—') : String(leerProp(v, 'name') || leerProp(v, 'label') || '—')),
        path: counterMeta?.path || (n ? String(leerProp(n, 'path') || '—') : String(leerProp(v, 'path') || '—')),
        tipo: counterMeta
          ? formatDiosRecursoJerarquiaTipo(counterMeta)
          : (() => {
            const loc = locMapCounter.byId.get(id);
            if (loc) return `${loc.suiteName || '—'} · ${loc.moduloName || 'Directo'}`;
            return n ? getTipoNodoLabel(n) || '—' : '—';
          })(),
        accionesText: accionesTextFromNode(n),
      };
    })
    .filter(Boolean) as DiosRow[];
  const rowsFromGetSorted = counterSource
    ? rowsFromGet
    : [...rowsFromGet].sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' })
    );
  const tablaFuenteGet = mostrarTablaRutasArbolDios && rowsFromGetSorted.length > 0;
  let tableRows: DiosRow[] = [];
  if (mostrarTablaRutasArbolDios) {
    tableRows = tablaFuenteGet ? rowsFromGetSorted : catalogRows;
    if (
      (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
      !soloLecturaDios
    ) {
      const rawSel = diosReglaRecursosSeleccion[endpoint.id] ?? [];
      const selSet = new Set(rawSel.map((id) => String(id).trim()).filter(Boolean));
      if (selSet.size > 0) {
        tableRows = catalogRows.filter((row) => selSet.has(String(row._id || '').trim()));
      }
    }
  } else if (soloLecturaDios) {
    tableRows = rowsFromGetSorted.length ? rowsFromGetSorted : catalogRows;
  } else {
    tableRows = catalogRows;
  }
  const recursosMostrar = acotarPorRegla && !catalogRows.length && rowsFromGetSorted.length
    ? rowsFromGetSorted
    : catalogRows;
  const recursosJerarquiaTree = acotarPorRegla
    ? diosRecursosJerarquiaTree
        .map((suite) => ({
          ...suite,
          modulos: suite.modulos
            .map((mod) => ({
              ...mod,
              formularios: mod.formularios.filter((f) => recursoIdSet.has(f._id)),
            }))
            .filter((mod) => mod.formularios.length > 0),
        }))
        .filter((suite) => suite.modulos.length > 0)
    : diosRecursosJerarquiaTree;
  const accionesMostrar = acotarPorRegla && accionReglaIdSet.size > 0
    ? (() => {
      const filtradas = acciones.filter((a) => accionReglaIdSet.has(a.id));
      if (filtradas.length) return filtradas;
      // Los ids de la regla no coinciden con el catálogo: se listan las acciones tal como las trae la regla.
      return comoLista(leerProp(reglaTecho, 'accionesUsu'))
        .map((a) => ({
          id: gobernanzaEntityId(a),
          label: String(leerProp(a, 'etiquetas') || leerProp(a, 'nombre') || leerProp(a, 'method') || gobernanzaEntityId(a)).trim(),
          method: String(leerProp(a, 'method') || '').trim(),
        }))
        .filter((a) => a.id) as typeof acciones;
    })()
    : acciones;
  const mostrarBloqueTablaReferenciaCorp = soloLecturaDios && !mostrarTablaRutasArbolDios;
  return {
    soloLecturaDios,
    acotarPorRegla,
    etiquetaReglaRol,
    mostrarTablaRutasArbolDios,
    tableRows,
    rowsFromGetSorted,
    recursosMostrar,
    recursosJerarquiaTree,
    accionesMostrar,
    mostrarBloqueTablaReferenciaCorp,
  };
}

/**
 * «Seleccionar todas»: con filtro de texto se suman solo las rutas visibles a lo ya marcado; sin filtro quedan
 * marcadas exactamente las listadas.
 */
export const idsAlSeleccionarTodas = (
  previos: string[] | undefined,
  recursos: Array<{ _id: string; name: string; path: string }>,
  filtro: string,
): string[] =>
  filtro.trim()
    ? Array.from(new Set([
      ...(previos ?? []),
      ...recursos
        .filter((r) => `${r.name} ${r.path}`.toLocaleLowerCase('es').includes(filtro.trim().toLocaleLowerCase('es')))
        .map((r) => r._id),
    ]))
    : recursos.map((r) => r._id);

/** Marca (`on`) o desmarca un grupo de ids sin duplicar, conservando el orden de llegada. */
export const alternarIds = (previos: string[] | undefined, ids: string[], on: boolean): string[] => {
  const next = new Set(previos ?? []);
  ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
  return Array.from(next);
};

/** Cuántos de los recursos listados están marcados. */
export const contarMarcados = (recursos: Array<{ _id: string }>, marcados: string[] | undefined): number =>
  recursos.filter((r) => (marcados ?? []).includes(r._id)).length;
