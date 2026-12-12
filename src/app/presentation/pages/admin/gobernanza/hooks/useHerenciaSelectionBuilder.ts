import { toast } from 'react-toastify';
import {
  alternarModuloExpandido,
  construirSuiteModelo,
  suitesSinCasillas,
  totalFormulariosDeSuite,
  vistaCoincideConBusqueda,
  type CriteriosArbol,
  type ModuloModelo,
  type NodoArbolRuta,
  type SuiteModelo,
} from '@/app/services/gobernanza/arbolSeleccionVistasService';
import { postConfigTenantTipoSincronizarJerarquiaCountersGlobales } from '@/app/services/admin/gobernanzaHerenciaSelectionBuilderService';
import { useParametrosGobernanzaCtx } from '../ParametrosGobernanzaCtx';
import type { EndpointSpec } from '../parametrosGobernanzaTypes';
import {
  buildVistaLocationMap,
  collectAllNodes,
  filterDiosJerarquiaTreeByAllowedIds,
  getEntityId,
  idsPermisoRefsCoinciden,
  isTenantSuperAdminScopeOption,
  vistaIdMatchesCatalog,
  vistaIdMatchesIdSet,
  type Accion,
  type CatalogSelection,
  type Vista,
} from '../parametrosGobernanzaPureHelpers';

/** Motivo por el que aún no hay vistas que mostrar. */
export type EstadoSinVistas = 'sinTenant' | 'sinRegla' | 'calculando' | 'sinCatalogo';

/**
 * Lógica del selector de vistas y acciones de un endpoint de gobernanza: filtra el árbol de rutas según el
 * contexto (regla, herencia, catálogo y búsqueda) y expone las acciones de selección.
 * @param endpoint Endpoint cuyo formulario se está parametrizando.
 * @returns Modelo de vista y manejadores.
 */
export function useHerenciaSelectionBuilder(endpoint: EndpointSpec) {
  const {
    diosRecursosJerarquiaFlat, diosRecursosJerarquiaLoading, diosRecursosJerarquiaTree, loadingData,
    loadingDeltaByEndpoint, rutasJerarquia, saFilterByEndpoint, suiteSelByEndpoint, tenantGlobalActor, vistas,
    expandedModulos, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, saJerarquiaPosicionDropdown, padreTotalVistas,
    reglasHerenciaSyncBusy, vistaSearchByEndpoint, setExpandedModulos, setVistaSearchByEndpoint,
    setCatalogSelectionFor, getCatalogSelection, getCatalogoVistaIdsRelacionadas,
    getExtraVistaIdsReglaPlantillaCrear, getSelectedRuleCatalogKey, getPermisosCatalog, getFieldValue,
    resolveTenantGlobalParaReglasEndpoint, resolverVistaDesdeRutasSeguridad, actorEsTenantCorporativoScope,
    actorEsTenantSuperAdmin, consultaReglasGlobalesRamaCorporativo, endpointEsReglasGlobalesTenant,
    findReglaJerarquiaPorSa, hydrateData, sincronizarCatalogoReglasYHerencia, toggleCatalogItem,
  } = useParametrosGobernanzaCtx();

  // Fuente declarada para el manifiesto de endpoints (autoriza por vista y solo sigue referencias hechas dentro
  // del hook): la vista ya declaraba la sincronización de counters globales y debe conservar ese permiso.
  void postConfigTenantTipoSincronizarJerarquiaCountersGlobales;

  const endpointId = endpoint.id;
  const selected: CatalogSelection = getCatalogSelection(endpointId);
  const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpointId) as { vistasCatalogo: Vista[]; accionesCatalogo: Accion[] };
  const soloConsultaReglasGlobales = consultaReglasGlobalesRamaCorporativo(endpointId);
  const esCorporativo = actorEsTenantCorporativoScope();
  const busquedaTexto = vistaSearchByEndpoint[endpointId] || '';
  const vistaSearch = String(busquedaTexto).trim().toLowerCase();
  const coincideBusqueda = (vista: unknown): boolean => vistaCoincideConBusqueda(vista, vistaSearch);
  const esActualizarReglas = endpointId === 'tenant-actualizar-global-reglas';
  const permAdminGlobalUx =
    endpointId === 'perm-admin-tenant-global' || PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId);

  const seleccionado = (key: 'vistas' | 'acciones', catalogId: string): boolean =>
    selected[key].some((id) => id === catalogId || idsPermisoRefsCoinciden(id, catalogId));

  /** Marca todas las vistas relacionadas y todas las acciones del catálogo. */
  const seleccionarTodas = (): void => {
    if (actorEsTenantCorporativoScope()) return;
    setCatalogSelectionFor(endpointId, {
      vistas: getCatalogoVistaIdsRelacionadas(endpointId),
      acciones: accionesCatalogo.map((a) => a.id),
    });
  };

  const limpiarSeleccion = (): void => setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });

  const buscarVista = (valor: string): void =>
    setVistaSearchByEndpoint((prev) => ({ ...prev, [endpointId]: valor }));

  /** Vuelve a leer las reglas del servidor y aplica la herencia al formulario. */
  const sincronizar = (): void => {
    if (actorEsTenantCorporativoScope()) {
      toast.error('Sin permisos para actualizar catálogo y herencia.');
      return;
    }
    void sincronizarCatalogoReglasYHerencia(endpointId);
  };

  const resolverEstadoSinVistas = (): EstadoSinVistas => {
    const tgSel = esActualizarReglas ? resolveTenantGlobalParaReglasEndpoint(endpointId) : '';
    const ruleSel = esActualizarReglas ? getFieldValue(endpointId, 'x-regla-id').trim() : '';
    const saSelActualizar = esActualizarReglas
      ? String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim()
      : '';
    const reglaPorSaActualizar =
      esActualizarReglas && saSelActualizar ? findReglaJerarquiaPorSa(saSelActualizar) : undefined;
    if (esActualizarReglas && !tgSel && !ruleSel && !reglaPorSaActualizar) return 'sinTenant';
    if (esActualizarReglas && tgSel && !ruleSel) return 'sinRegla';
    if (esActualizarReglas && !!loadingDeltaByEndpoint[endpointId]) return 'calculando';
    return 'sinCatalogo';
  };

  /** Construye el contenido de la columna de vistas según haya suite, regla o solo catálogo. */
  const construirPanelVistas = () => {
    const arbol = rutasJerarquia as unknown as NodoArbolRuta[];
    const suiteId = suiteSelByEndpoint[endpointId] || '';
    const suiteNodo = suiteId ? arbol.find((s) => s._id === suiteId) : null;

    const forzarTechoCatalogo = endpointId === 'perm-usuario-tenant-global';
    const esReglasGlobalesTenant = endpointEsReglasGlobalesTenant(endpointId);
    const tgSelReglas = esReglasGlobalesTenant ? resolveTenantGlobalParaReglasEndpoint(endpointId) : '';
    const tenantGlobalElegidoReglas = Boolean(
      esReglasGlobalesTenant && tgSelReglas && !isTenantSuperAdminScopeOption(tgSelReglas),
    );
    const allowedVistaIds: Set<string> = actorEsTenantSuperAdmin()
      ? (forzarTechoCatalogo || esReglasGlobalesTenant
          ? new Set(vistasCatalogo.map((v) => v.id))
          : new Set<string>())
      : new Set(vistasCatalogo.map((v) => v.id));

    const catalogRelacionadasIds: string[] = getCatalogoVistaIdsRelacionadas(endpointId);
    const catalogRelacionadasSet = new Set(catalogRelacionadasIds.map((id) => String(id)));
    // Misma regla que admin: solo cuentan checks que existen en el universo renderizable/contable.
    const vistasSeleccionadasConteo = permAdminGlobalUx || endpointId === 'perm-usuario-tenant-global'
      ? selected.vistas.filter((id) => catalogRelacionadasSet.has(String(id))).length
      : selected.vistas.length;

    const criterios: CriteriosArbol = {
      vistasCatalogo,
      allowedVistaIds,
      coincideBusqueda,
      esReglaSeleccionada: !!getSelectedRuleCatalogKey(endpointId),
      tenantGlobalElegidoReglas,
      esReglasGlobalesTenant,
      // IDs de rutas activas (fuente de verdad del frontend)
      vistaIdsActivos: new Set(vistas.map((v) => v.id)),
      extraIdsPlantillaCrear: getExtraVistaIdsReglaPlantillaCrear(endpointId),
    };
    const vistaLocMaps = buildVistaLocationMap(rutasJerarquia);
    const modeloDeSuite = (suite: NodoArbolRuta): SuiteModelo | null => construirSuiteModelo(suite, {
      ...criterios, endpointId, vistasSeleccionadas: selected.vistas, vistaLocMaps, expandedModulos,
    });

    // Suite seleccionada: mostrar solo esa suite
    if (suiteNodo) {
      return {
        modo: 'suite' as const,
        nombreSuite: suiteNodo.name,
        marcadas: vistasSeleccionadasConteo,
        total: totalFormulariosDeSuite(suiteNodo, criterios),
        suite: modeloDeSuite(suiteNodo),
      };
    }

    const mostrarArbolCompleto =
      criterios.esReglaSeleccionada ||
      tenantGlobalElegidoReglas ||
      endpointId === 'perm-usuario-tenant-global' ||
      endpointId === 'perm-admin-tenant-global' ||
      PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) ||
      endpointId === 'tenant-crear-global-reglas';

    // Sin suite y sin regla: lista plana del catálogo
    if (!mostrarArbolCompleto) {
      return { modo: 'plana' as const, vistas: vistasCatalogo.filter(coincideBusqueda) };
    }

    // Regla seleccionada sin suite: TODAS las suites con jerarquía completa
    const idsPresentesEnArbol = new Set<string>();
    arbol.forEach((suite) => {
      (collectAllNodes(suite.children || []) as NodoArbolRuta[]).forEach((n) => {
        const nid = getEntityId(n);
        if (nid) idsPresentesEnArbol.add(nid);
      });
    });
    diosRecursosJerarquiaFlat.forEach((r) => {
      const rid = String(r._id || '').trim();
      if (rid) idsPresentesEnArbol.add(rid);
    });

    const suitesConNodos = arbol.filter((s) => Array.isArray(s.children) && s.children.length > 0);
    const total =
      saJerarquiaPosicionDropdown?.esHijo &&
      padreTotalVistas != null &&
      endpointId === 'tenant-crear-global-reglas'
        ? padreTotalVistas
        : catalogRelacionadasIds.length;
    const vistasFueraArbol = vistasCatalogo.filter(
      (v) => v?.id && !vistaIdMatchesIdSet(String(v.id), idsPresentesEnArbol),
    );
    const catalogIdSet = new Set(vistasCatalogo.map((v) => String(v.id)));
    const vistasIdsSinFilaCatalogo = selected.vistas.filter(
      (vid) => !catalogIdSet.has(String(vid)) && !vistaIdMatchesCatalog(vid, vistasCatalogo),
    );
    const usarJerarquiaCounterPermAdmin =
      permAdminGlobalUx && (diosRecursosJerarquiaTree.length > 0 || diosRecursosJerarquiaFlat.length > 0);
    const vistasSinCatResueltas =
      endpointId === 'perm-usuario-tenant-global'
        ? vistasIdsSinFilaCatalogo
            .map((vid) => {
              const meta = resolverVistaDesdeRutasSeguridad(vid) as { label: string; path?: string };
              return { id: vid, label: meta.label, path: meta.path, sinRutaSeguridad: meta.label === vid && !meta.path };
            })
            .filter((m) => coincideBusqueda({ id: m.id, label: m.label, name: m.label, path: m.path }))
        : [];
    const huerfanosVisibles = vistasFueraArbol.filter(coincideBusqueda);
    const mostrarHuerfanosCatalogo =
      (permAdminGlobalUx ||
        endpointId === 'perm-usuario-tenant-global' ||
        tenantGlobalElegidoReglas ||
        endpointId === 'tenant-actualizar-global-reglas' ||
        endpointId === 'tenant-crear-global-reglas') &&
      huerfanosVisibles.length > 0;
    const arbolSinCheckboxes =
      (endpointId === 'tenant-actualizar-global-reglas' || endpointId === 'tenant-crear-global-reglas') &&
      vistasCatalogo.length > 0 &&
      suitesSinCasillas(suitesConNodos, criterios);

    return {
      modo: 'todas' as const,
      marcadas: vistasSeleccionadasConteo,
      total,
      usarJerarquiaCounterPermAdmin,
      counterTree: usarJerarquiaCounterPermAdmin
        ? filterDiosJerarquiaTreeByAllowedIds(diosRecursosJerarquiaTree, catalogIdSet)
        : [],
      counterFlat: usarJerarquiaCounterPermAdmin
        ? diosRecursosJerarquiaFlat.filter((r) => catalogIdSet.has(String(r._id || '').trim()))
        : [],
      counterLoading: diosRecursosJerarquiaLoading && !diosRecursosJerarquiaTree.length,
      suites: usarJerarquiaCounterPermAdmin || arbolSinCheckboxes
        ? []
        : suitesConNodos.map(modeloDeSuite).filter((s): s is SuiteModelo => s !== null),
      arbolSinCheckboxes,
      catalogoVisible: vistasCatalogo.filter(coincideBusqueda),
      mostrarHuerfanos: mostrarHuerfanosCatalogo && !arbolSinCheckboxes,
      huerfanosVisibles,
      huerfanosMarcados: vistasFueraArbol.filter((v) => selected.vistas.includes(v.id)).length,
      vistasSinCatResueltas,
      totalSinFilaCatalogo: vistasIdsSinFilaCatalogo.length,
    };
  };

  return {
    selected,
    vistasCatalogo,
    accionesCatalogo,
    soloConsultaReglasGlobales,
    esCorporativo,
    busquedaTexto,
    hayBusqueda: Boolean(vistaSearch),
    permAdminGlobalUx,
    reglasHerenciaSyncBusy,
    loadingData,
    estadoSinVistas: vistasCatalogo.length ? null : resolverEstadoSinVistas(),
    panelVistas: vistasCatalogo.length ? construirPanelVistas() : null,
    seleccionado,
    seleccionarTodas,
    limpiarSeleccion,
    buscarVista,
    sincronizar,
    recargarDatos: (): void => void hydrateData({ force: true }),
    marcar: (key: 'vistas' | 'acciones', id: string, checked: boolean): void => toggleCatalogItem(endpointId, key, id, checked),
    cambiarSeleccionVistas: (ids: string[]): void =>
      setCatalogSelectionFor(endpointId, { vistas: ids, acciones: selected.acciones }),
    alternarModulo: (modulo: ModuloModelo): void =>
      setExpandedModulos((prev) => alternarModuloExpandido(prev, modulo)),
  };
}
