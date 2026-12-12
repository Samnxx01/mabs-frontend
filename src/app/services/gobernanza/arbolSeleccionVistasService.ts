/**
 * Modelo de vista (puro) del selector de vistas y permisos de gobernanza: qué nodos del árbol de rutas se muestran,
 * cuáles están marcados o fuera de regla y los contadores por suite y módulo. Sin React, estado ni HTTP.
 */
import {
  collectAllNodes,
  contarVistasCatalogoEnModulo,
  contarVistasCatalogoEnSuite,
  esNodoFormularioLike,
  getEntityId,
  getModuloNodes,
  getTipoNodoLabel,
  idsPermisoRefsCoinciden,
  vistaIdMatchesCatalog,
  type Vista,
  type VistaLoc,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { contarFormularios, contarFormulariosMarcados, preferirConteoCatalogo } from '@/app/services/gobernanza/conteosGobernanza';

/** Nodo del árbol de rutas (suite, módulo, formulario o subformulario). */
export interface NodoArbolRuta {
  _id?: string;
  name?: string;
  path?: string;
  children?: NodoArbolRuta[];
}

/** Criterios con los que se decide qué formularios de un módulo son visibles. */
export interface CriteriosArbol {
  vistasCatalogo: Vista[];
  /** Si tiene elementos, solo se admiten nodos del catálogo o de este conjunto. */
  allowedVistaIds: Set<string>;
  coincideBusqueda: (nodo: NodoArbolRuta) => boolean;
  esReglaSeleccionada: boolean;
  tenantGlobalElegidoReglas: boolean;
  esReglasGlobalesTenant: boolean;
  vistaIdsActivos: Set<string>;
  extraIdsPlantillaCrear: Set<string>;
}

/** Indica si la vista del catálogo o el nodo del árbol contiene el texto buscado (en minúsculas). */
export const vistaCoincideConBusqueda = (vista: unknown, busqueda: string): boolean => {
  if (!busqueda) return true;
  const v = vista as Partial<Record<'id' | '_id' | 'label' | 'name' | 'path' | 'component', unknown>> | null | undefined;
  return [v?.id, v?._id, v?.label, v?.name, v?.path, v?.component]
    .some((value) => String(value || '').toLowerCase().includes(busqueda));
};

/**
 * Nodos visibles de un módulo:
 * - Si hay regla: todos los nodos activos del árbol (habilitados si están en catálogo).
 * - Si hay catálogo sin regla: nodos en catálogo o FORMULARIO/SUBFORMULARIO.
 * - Sin catálogo: solo FORMULARIO/SUBFORMULARIO.
 */
export function formulariosDeModulo(modulo: NodoArbolRuta, c: CriteriosArbol): NodoArbolRuta[] {
  const hasCatalogFilter = c.vistasCatalogo.length > 0;
  return (collectAllNodes(modulo.children || []) as NodoArbolRuta[]).filter((f) => {
    const fid = getEntityId(f);
    if (!fid) return false;
    if (
      c.allowedVistaIds.size > 0 &&
      !vistaIdMatchesCatalog(fid, c.vistasCatalogo) &&
      !c.allowedVistaIds.has(fid)
    ) {
      let allowed = false;
      c.allowedVistaIds.forEach((aid) => {
        if (idsPermisoRefsCoinciden(aid, fid)) allowed = true;
      });
      if (!allowed) return false;
    }
    if (!c.coincideBusqueda(f)) return false;
    if ((c.esReglaSeleccionada || c.tenantGlobalElegidoReglas) && c.esReglasGlobalesTenant) {
      return (
        vistaIdMatchesCatalog(fid, c.vistasCatalogo) ||
        c.extraIdsPlantillaCrear.has(fid) ||
        esNodoFormularioLike(f)
      );
    }
    if (c.esReglaSeleccionada) {
      // Mostrar cualquier nodo que esté activo en el árbol de rutas
      return (
        c.vistaIdsActivos.has(fid) ||
        esNodoFormularioLike(f) ||
        c.extraIdsPlantillaCrear.has(fid)
      );
    }
    return esNodoFormularioLike(f) || (hasCatalogFilter && vistaIdMatchesCatalog(fid, c.vistasCatalogo));
  });
}

/** Total de formularios visibles de los módulos de una suite. */
export const totalFormulariosDeSuite = (suite: NodoArbolRuta, c: CriteriosArbol): number =>
  contarFormularios(getModuloNodes(suite) as NodoArbolRuta[], (m) => formulariosDeModulo(m, c));

/** Indica si ningún módulo de las suites tiene formularios visibles (árbol sin casillas). */
export const suitesSinCasillas = (suites: NodoArbolRuta[], c: CriteriosArbol): boolean =>
  suites.every((suite) => (getModuloNodes(suite) as NodoArbolRuta[]).every((m) => formulariosDeModulo(m, c).length === 0));

/** Nodo ya preparado para pintar en el árbol. */
export interface NodoVistaModelo {
  id: string;
  nombre: string | undefined;
  path: string | undefined;
  seleccionable: boolean;
  esSubFormulario: boolean;
  enCatalogo: boolean;
  profundidad: number;
  hijos: NodoVistaModelo[];
}

export interface ModuloModelo {
  clave: string;
  nombre: string | undefined;
  moduleKey: string;
  closedKey: string;
  expandidoPorDefecto: boolean;
  expandido: boolean;
  marcadas: number;
  total: number;
  nodos: NodoVistaModelo[];
}

export interface SuiteModelo {
  clave: string;
  nombre: string | undefined;
  parametrizadas: number;
  total: number;
  modulos: ModuloModelo[];
}

interface OpcionesSuite extends CriteriosArbol {
  endpointId: string;
  vistasSeleccionadas: string[];
  vistaLocMaps: { byId: Map<string, VistaLoc>; byPath: Map<string, VistaLoc> };
  expandedModulos: Set<string>;
}

/** Poda el árbol de un módulo a los nodos que son (o contienen) un formulario visible. */
function construirNodos(
  nodos: NodoArbolRuta[],
  formularioIds: Set<string>,
  c: CriteriosArbol,
  profundidad: number,
): NodoVistaModelo[] {
  const tieneDescendienteVisible = (node: NodoArbolRuta): boolean => {
    if (formularioIds.has(getEntityId(node))) return true;
    return (Array.isArray(node.children) ? node.children : []).some(tieneDescendienteVisible);
  };
  const sinCatalogo = c.vistasCatalogo.length === 0;
  return nodos.filter(tieneDescendienteVisible).map((nodo) => {
    const id = getEntityId(nodo);
    return {
      id,
      nombre: nodo.name,
      path: nodo.path,
      seleccionable: formularioIds.has(id),
      esSubFormulario: getTipoNodoLabel(nodo) === 'SUBFORMULARIO',
      enCatalogo: sinCatalogo || vistaIdMatchesCatalog(id, c.vistasCatalogo),
      profundidad,
      hijos: construirNodos(Array.isArray(nodo.children) ? nodo.children : [], formularioIds, c, profundidad + 1),
    };
  });
}

/**
 * Jerarquía módulo → formularios de una suite, con sus contadores.
 * @returns El modelo de la suite o `null` si no tiene módulos.
 */
export function construirSuiteModelo(suite: NodoArbolRuta, o: OpcionesSuite): SuiteModelo | null {
  const modulos = getModuloNodes(suite) as NodoArbolRuta[];
  if (modulos.length === 0) return null;
  const suiteId = getEntityId(suite);
  const formulariosDe = (m: NodoArbolRuta) => formulariosDeModulo(m, o);
  const totalCatalogEnArbol = contarFormularios(modulos, formulariosDe);
  const selectedSet = new Set(o.vistasSeleccionadas.map((x) => String(x)));
  const parametrizadasEnArbol = contarFormulariosMarcados(modulos, formulariosDe, getEntityId, selectedSet);
  const catalogSuite = contarVistasCatalogoEnSuite(
    suiteId,
    o.vistasCatalogo,
    o.vistasSeleccionadas,
    o.vistaLocMaps.byId,
    o.vistaLocMaps.byPath,
  );
  const conteo = preferirConteoCatalogo(catalogSuite, parametrizadasEnArbol, totalCatalogEnArbol);

  const modelos: ModuloModelo[] = [];
  modulos.forEach((modulo) => {
    const formularios = formulariosDe(modulo);
    if (formularios.length === 0) return;
    const moduleKey = `${o.endpointId}::${modulo._id}`;
    const closedKey = `${moduleKey}::closed`;
    const expandidoPorDefecto = o.endpointId === 'perm-usuario-tenant-global';
    const catalogModulo = contarVistasCatalogoEnModulo(
      suiteId,
      getEntityId(modulo),
      o.vistasCatalogo,
      o.vistasSeleccionadas,
      o.vistaLocMaps.byId,
      o.vistaLocMaps.byPath,
    );
    const { parametrizadas, total } = preferirConteoCatalogo(
      catalogModulo,
      formularios.filter((f) => selectedSet.has(getEntityId(f))).length,
      formularios.length,
    );
    modelos.push({
      clave: getEntityId(modulo),
      nombre: modulo.name,
      moduleKey,
      closedKey,
      expandidoPorDefecto,
      expandido: expandidoPorDefecto ? !o.expandedModulos.has(closedKey) : o.expandedModulos.has(moduleKey),
      marcadas: parametrizadas,
      total,
      nodos: construirNodos(modulo.children || [], new Set(formularios.map((f) => getEntityId(f))), o, 0),
    });
  });

  return {
    clave: getEntityId(suite),
    nombre: suite.name,
    parametrizadas: conteo.parametrizadas,
    total: conteo.total,
    modulos: modelos,
  };
}

/** Abre o cierra un módulo (los expandidos por defecto guardan la marca de «cerrado»). */
export function alternarModuloExpandido(
  prev: Set<string>,
  modulo: Pick<ModuloModelo, 'moduleKey' | 'closedKey' | 'expandidoPorDefecto'>,
): Set<string> {
  const next = new Set(prev);
  const clave = modulo.expandidoPorDefecto ? modulo.closedKey : modulo.moduleKey;
  if (next.has(clave)) next.delete(clave); else next.add(clave);
  return next;
}
