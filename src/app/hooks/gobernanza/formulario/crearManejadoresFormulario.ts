/**
 * Secuencias que dispara cada selector de GobernanzaFormFieldsInner (limpiar campos dependientes, cargar datos),
 * movidas tal cual (§ Componentes sin lógica). No guarda estado: se crea en cada pintado con el contexto vigente.
 */
import type { Dispatch, SetStateAction } from 'react';
import { camposAlCambiarNivel } from '@/app/services/gobernanza/formulario/nivelTenant';
import { alternarUsuarioDestino, seleccionDesdeHerencia, tenantCorporativoDeHerencia } from '@/app/services/gobernanza/formulario/camposTenant';
import { isTenantSuperAdminScopeOption, type GenericSelectOption } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

type EventoValor = { target: { value: string } };
type EventoMarca = { target: { checked: boolean } };
type Filas = Record<string, any>;

// Los tipos exactos viven en la capa visual; aquí basta con la forma que usa cada manejador.
type Funcion = (...args: any[]) => any;
type ActualizarPorEndpoint = Dispatch<SetStateAction<Record<string, any>>>;

/** Piezas del contexto de la pantalla que usan los manejadores; los nombres coinciden con los del contexto. */
export type ContextoManejadores = {
  setFieldValue: Funcion;
  setHerenciaAsociadaOptionsByEndpoint: ActualizarPorEndpoint;
  setHerenciaAsociadaDataByEndpoint: ActualizarPorEndpoint;
  fetchHerenciasAsociadasByTenantGlobal: Funcion;
  applyHerenciaAsociadaSelection: Funcion;
  fetchHerenciasConReglasParaTenant: Funcion;
  setVistasDesactivarSeleccion: ActualizarPorEndpoint;
  setUsuariosDestinoSel: ActualizarPorEndpoint;
  sincronizarContextoTenantGlobalPermUsuario: Funcion;
  setCatalogSelectionFor: Funcion;
  setDiosReglaUsuariosPorTenantFor: Funcion;
  setPermisos: Funcion;
  aplicarUsuariosDesdeJerarquiaRef: Funcion;
  cargarUsuariosParaEndpoint: Funcion;
  herenciaAsociadaDataByEndpoint: Record<string, Filas>;
  resolveSaIdCanonicoParaReglas: Funcion;
  setSaFilterByEndpoint: ActualizarPorEndpoint;
  limpiarActualizarReglasAlCambiarSa: Funcion;
  refreshReglasCatalogoPorSaActualizar: (endpointId: string, saId: string) => Promise<{ rulesMap: Record<string, any> }>;
  actualizarReglasGlobalesSoloLectura: Funcion;
  seleccionarReglaJerarquiaPorSaActualizar: Funcion;
  getTenantGlobalesOpcionesPorSaActualizar: Funcion;
  setTenantFilterByEndpoint: ActualizarPorEndpoint;
  seleccionarReglaParametrizadaPorTenantActualizar: Funcion;
  setDeltaByEndpoint: ActualizarPorEndpoint;
  setReglasPoliticasRuntimeSel: ActualizarPorEndpoint;
  herenciasExistentesPorTG: Record<string, any[]>;
  cargarHerenciasPorUsuario: Funcion;
  tenantGlobalSelects: Record<string, GenericSelectOption[]>;
  tenantGlobalActor: any;
  ruleCatalog: Record<string, any>;
  herenciasUsuario: any[];
  setSuiteSelByEndpoint: ActualizarPorEndpoint;
};

export function crearManejadoresFormulario(endpoint: { id: string }, contexto: ContextoManejadores) {
  const {
    setFieldValue,
    setHerenciaAsociadaOptionsByEndpoint,
    setHerenciaAsociadaDataByEndpoint,
    fetchHerenciasAsociadasByTenantGlobal,
    applyHerenciaAsociadaSelection,
    fetchHerenciasConReglasParaTenant,
    setVistasDesactivarSeleccion,
    setUsuariosDestinoSel,
    sincronizarContextoTenantGlobalPermUsuario,
    setCatalogSelectionFor,
    setDiosReglaUsuariosPorTenantFor,
    setPermisos,
    aplicarUsuariosDesdeJerarquiaRef,
    cargarUsuariosParaEndpoint,
    herenciaAsociadaDataByEndpoint,
    resolveSaIdCanonicoParaReglas,
    setSaFilterByEndpoint,
    limpiarActualizarReglasAlCambiarSa,
    refreshReglasCatalogoPorSaActualizar,
    actualizarReglasGlobalesSoloLectura,
    seleccionarReglaJerarquiaPorSaActualizar,
    getTenantGlobalesOpcionesPorSaActualizar,
    setTenantFilterByEndpoint,
    seleccionarReglaParametrizadaPorTenantActualizar,
    setDeltaByEndpoint,
    setReglasPoliticasRuntimeSel,
    herenciasExistentesPorTG,
    cargarHerenciasPorUsuario,
    tenantGlobalSelects,
    tenantGlobalActor,
    ruleCatalog,
    herenciasUsuario,
    setSuiteSelByEndpoint,
  } = contexto;

  return {
    /** Valor elegido en un selector de tenant; si es el nivel, reinicia los campos que dependen de él. */
    alCambiarSelectorTenant(fieldName: string, valor: string, actorEsTenantGlobalPuro: boolean) {
      setFieldValue(endpoint.id, fieldName, valor);
      if (fieldName === 'nvlGeneracionTenant') {
        camposAlCambiarNivel(tenantGlobalSelects.nvlGeneracionTenant || [], valor, actorEsTenantGlobalPuro, tenantGlobalActor)
          .forEach(([campo, nuevo]) => setFieldValue(endpoint.id, campo, nuevo));
      }
    },

    /** Listado de herencias: cambia el TG/SA, limpia lo dependiente y carga sus herencias. */
    alCambiarTenantListarHerencias(e: EventoValor) {
      const nextValue = e.target.value;
      setFieldValue(endpoint.id, 'tenantGlobal', nextValue);
      setFieldValue(endpoint.id, 'herenciaAsociada', '');
      setFieldValue(endpoint.id, 'tenantCorporativo', '');
      setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpoint.id]: [] }));
      setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpoint.id]: {} }));
      if (nextValue) fetchHerenciasAsociadasByTenantGlobal(endpoint.id, nextValue);
    },

    /** Listado de herencias: fija la herencia, su corporativo y aplica su selección. */
    alCambiarHerenciaListada(e: EventoValor, herenciaById: Filas) {
      const nextId = e.target.value;
      setFieldValue(endpoint.id, 'herenciaAsociada', nextId);
      const row = herenciaById[nextId];
      const tc = tenantCorporativoDeHerencia(row);
      setFieldValue(endpoint.id, 'tenantCorporativo', tc);
      if (nextId) applyHerenciaAsociadaSelection(endpoint.id, nextId);
    },

    /** Listado de asignaciones: cambia el TG y carga sus herencias con reglas. */
    alCambiarTenantListarAsignaciones(e: EventoValor) {
      const nextValue = e.target.value;
      setFieldValue(endpoint.id, 'tenantGlobal', nextValue);
      setFieldValue(endpoint.id, 'herenciaAsociada', '');
      setFieldValue(endpoint.id, 'tenantCorporativo', '');
      setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpoint.id]: [] }));
      setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpoint.id]: {} }));
      if (nextValue) fetchHerenciasConReglasParaTenant(endpoint.id, nextValue);
    },

    /** Listado de asignaciones: fija la herencia y su corporativo sin aplicar la selección. */
    alCambiarHerenciaVisual(e: EventoValor, herenciaById: Filas) {
      const nextId = e.target.value;
      setFieldValue(endpoint.id, 'herenciaAsociada', nextId);
      const row = herenciaById[nextId];
      const tc = tenantCorporativoDeHerencia(row);
      setFieldValue(endpoint.id, 'tenantCorporativo', tc);
    },

    /** Desactivar/eliminar: cambia el TG y limpia herencia, vista objetivo y selección. */
    alCambiarTenantBaja(e: EventoValor) {
      const nextValue = e.target.value;
      setFieldValue(endpoint.id, 'tenantGlobal', nextValue);
      setFieldValue(endpoint.id, 'herenciaAsociada', '');
      setFieldValue(endpoint.id, 'tenantCorporativo', '');
      setFieldValue(endpoint.id, 'vistaObjetivoId', '');
      setFieldValue(endpoint.id, 'id', '');
      setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpoint.id]: [] }));
      setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpoint.id]: {} }));
      setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpoint.id]: [] }));
      if (nextValue) fetchHerenciasConReglasParaTenant(endpoint.id, nextValue, { notify: true });
    },

    /** Desactivar/eliminar: elige la herencia a dar de baja. */
    alElegirHerenciaBaja(h: { id: string }, herenciaById: Filas) {
      setFieldValue(endpoint.id, 'herenciaAsociada', h.id);
      setFieldValue(endpoint.id, 'id', h.id);
      setFieldValue(endpoint.id, 'vistaObjetivoId', '');
      setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpoint.id]: [] }));
      const row = herenciaById[h.id];
      const tc = tenantCorporativoDeHerencia(row);
      setFieldValue(endpoint.id, 'tenantCorporativo', tc);
    },

    /** Permisos de usuario (alcance tenant global): cambia el TG y sincroniza su contexto. */
    alCambiarTgPermisoPropio(e: EventoValor) {
      const nextTg = e.target.value;
      setFieldValue(endpoint.id, 'tenantGlobalScope', nextTg);
      setFieldValue(endpoint.id, 'heredaGlobal', '');
      setUsuariosDestinoSel((prev) => ({ ...prev, [endpoint.id]: [] }));
      if (nextTg) void sincronizarContextoTenantGlobalPermUsuario(endpoint.id, nextTg);
    },

    /** Permisos de usuario (alcance superadmin): sin TG limpia; con TG sincroniza su contexto. */
    alCambiarTgPermisoListado(e: EventoValor) {
      const nextTg = e.target.value;
      if (!nextTg) {
        setFieldValue(endpoint.id, 'tenantGlobalScope', '');
        setFieldValue(endpoint.id, 'heredaGlobal', '');
        setUsuariosDestinoSel((prev) => ({ ...prev, [endpoint.id]: [] }));
        setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
        return;
      }
      void sincronizarContextoTenantGlobalPermUsuario(endpoint.id, nextTg);
    },

    /** Usuario no principal de la rama SA: la lista de herencias pasa a ser la suya (o la del SA). */
    alElegirUsuarioHerencia(usuarioId: string, saIdUsuarios: string, scopeVal: string) {
      setDiosReglaUsuariosPorTenantFor(endpoint.id, saIdUsuarios, usuarioId ? [usuarioId] : []);
      // La lista de herencias asociadas pasa a ser la del usuario elegido (o la del SA si se limpia).
      if (saIdUsuarios) {
        setFieldValue(endpoint.id, 'herenciaAsociada', '');
        fetchHerenciasConReglasParaTenant(endpoint.id, scopeVal, { notify: false, usuarioId });
      }
    },

    /** Selector de tenant; en «crear reglas globales» reinicia plantilla y permisos y carga usuarios. */
    alCambiarTenantCampo(e: EventoValor, field: { name: string }) {
      const v = e.target.value;
      setFieldValue(endpoint.id, field.name, v);
      if (endpoint.id === 'tenant-crear-global-reglas') {
        setFieldValue(endpoint.id, 'reglaPlantillaId', '');
        setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
        setPermisos(endpoint.id, [{ vistaId: '', accionId: [] }]);
      }
      const trimmed = v.trim();
      if (
        endpoint.id === 'tenant-crear-global-reglas' &&
        trimmed &&
        !isTenantSuperAdminScopeOption(trimmed)
      ) {
        aplicarUsuariosDesdeJerarquiaRef(endpoint.id, trimmed);
        void cargarUsuariosParaEndpoint(endpoint.id, trimmed);
      }
    },

    /** Parametrizar permisos: fija herencia y corporativo y aplica la selección. */
    alCambiarHerenciaConCorporativo(e: EventoValor) {
      const nextId = e.target.value;
      setFieldValue(endpoint.id, 'herenciaAsociada', nextId);
      const row = (herenciaAsociadaDataByEndpoint[endpoint.id] || {})[nextId];
      const tc = tenantCorporativoDeHerencia(row);
      setFieldValue(endpoint.id, 'tenantCorporativo', tc);
      applyHerenciaAsociadaSelection(endpoint.id, nextId);
    },

    /** Actualizar reglas: al cambiar de SuperAdmin recarga su catálogo y elige la regla que corresponde. */
    alCambiarSaReglas(nextSa: string) {
      const canonico = resolveSaIdCanonicoParaReglas(nextSa);
      setSaFilterByEndpoint((prev) => ({ ...prev, [endpoint.id]: canonico || nextSa }));
      limpiarActualizarReglasAlCambiarSa(endpoint.id);
      void refreshReglasCatalogoPorSaActualizar(endpoint.id, canonico || nextSa).then(
        ({ rulesMap }) => {
          const catalogMerged = { ...ruleCatalog, ...rulesMap };
          if (!actualizarReglasGlobalesSoloLectura()) {
            seleccionarReglaJerarquiaPorSaActualizar(
              endpoint.id,
              canonico || nextSa,
              rulesMap,
            );
          }
          if (actualizarReglasGlobalesSoloLectura()) {
            const opts = getTenantGlobalesOpcionesPorSaActualizar(
              canonico || nextSa,
              catalogMerged,
            );
            const autoTg = String(opts[0]?.id || '').trim();
            if (autoTg) {
              setTenantFilterByEndpoint((prev) => ({ ...prev, [endpoint.id]: autoTg }));
              seleccionarReglaParametrizadaPorTenantActualizar(
                endpoint.id,
                autoTg,
                catalogMerged,
              );
            }
          }
        },
      );
    },

    /** Desactivar/eliminar reglas: cambia el tenant y reinicia todo lo que depende de él. */
    alCambiarTenantFiltroReglas(e: EventoValor, field: { name: string }) {
      const nextTenant = e.target.value;
      setTenantFilterByEndpoint((prev) => ({ ...prev, [endpoint.id]: nextTenant }));
      setFieldValue(endpoint.id, field.name, '');
      setDeltaByEndpoint((prev) => {
        const next = { ...prev };
        delete next[endpoint.id];
        return next;
      });
      setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
      setPermisos(endpoint.id, [{ vistaId: '', accionId: [] }]);
      setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpoint.id]: [] }));
      if (nextTenant && !isTenantSuperAdminScopeOption(nextTenant)) {
        aplicarUsuariosDesdeJerarquiaRef(endpoint.id, nextTenant);
        void cargarUsuariosParaEndpoint(endpoint.id, nextTenant);
      }
    },

    /** Herencia o regla usada como techo: deja marcado su catálogo. */
    alElegirHerenciaParametrizada(e: EventoValor, tsaSelected: string) {
      const herenciaId = e.target.value;
      setFieldValue(endpoint.id, 'heredaGlobal', herenciaId);
      setSuiteSelByEndpoint((prev) => ({ ...prev, [endpoint.id]: '' }));
      if (!herenciaId) {
        setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
        return;
      }
      setCatalogSelectionFor(endpoint.id, seleccionDesdeHerencia(
        [...herenciasUsuario, ...(herenciasExistentesPorTG[tsaSelected] || [])], herenciaId,
      ));
    },

    /** Cambia el corporativo destino, olvida los usuarios marcados y carga los del TG. */
    alCambiarCorporativoDestino(e: EventoValor, tgId: string) {
      const nextCorp = e.target.value;
      setFieldValue(endpoint.id, 'tenantCorporativoScope', nextCorp);
      setUsuariosDestinoSel((prev) => ({ ...prev, [endpoint.id]: [] }));
      if (nextCorp && tgId) cargarUsuariosParaEndpoint(endpoint.id, tgId);
    },

    /** Marca o desmarca un usuario destino; al marcar valida sus herencias. */
    alSeleccionarTodosDestino(endpointId: string, disponibles: Array<{ id: string }>) {
      setUsuariosDestinoSel((prev) => ({ ...prev, [endpointId]: disponibles.map((u) => u.id) }));
    },

    alLimpiarDestino(endpointId: string) {
      setUsuariosDestinoSel((prev) => ({ ...prev, [endpointId]: [] }));
    },

    alMarcarUsuarioDestino(e: EventoMarca, u: { id: string }, endpointId: string) {
      if (e.target.checked) cargarHerenciasPorUsuario(u.id);
      setUsuariosDestinoSel((prev) => {
        return { ...prev, [endpointId]: alternarUsuarioDestino(prev[endpointId], u.id, e.target.checked) };
      });
    },
  };
}
