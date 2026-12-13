import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { tenantDbService, type TenantDbConfig, type TenantDisponible } from '@/app/services/tenantDbService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { resolverConfigId, resolveSourceConfigIdFromCol, calcularMetricasMigracion } from './tenantDb/tenantDbCalculos';
import { useConexionTenantDb } from './tenantDb/useConexionTenantDb';
import { useConfiguracionSync } from './tenantDb/useConfiguracionSync';
import { useContenedoresTenant } from './tenantDb/useContenedoresTenant';
import { useNovedadesSync } from './tenantDb/useNovedadesSync';
import { useRemocionSync } from './tenantDb/useRemocionSync';
import { useSincronizacionDatos } from './tenantDb/useSincronizacionDatos';
import { useSincronizacionMasiva } from './tenantDb/useSincronizacionMasiva';

/**
 * Estado, efectos y acciones de TenantDbManager. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 * Compone los hooks de `tenantDb/`.
 */
/** Indica si el usuario guardado en localStorage tiene alcance tenantSuperAdmin; sin usuario o con datos inválidos, no. */
const leerEsSuperAdminLocal = (): boolean => {
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return false;
    const u = JSON.parse(userStr) as { tenantSuperAdminId?: unknown; auth?: { tenantScope?: { tenantSuperAdminId?: unknown } } } | null;
    const superAdminId =
      u?.tenantSuperAdminId ||
      u?.auth?.tenantScope?.tenantSuperAdminId ||
      '';
    return !!String(superAdminId).trim();
  } catch {
    return false;
  }
};

export function useTenantDbManager() {
  // Ruta de nivel superior montada vía rutas dinámicas: se renderiza dentro de un
  // Dialog abierto por defecto (ver return) para heredar el botón "Agrandar" de
  // DialogContent. Al cerrarlo, se navega hacia atrás en el historial.
  const navigate = useNavigate();

  // ── Estado general ──
  const [configs, setConfigs] = useState<TenantDbConfig[]>([]);

  const [loading, setLoading] = useState(true);

  const [connectivityLoadingId, setConnectivityLoadingId] = useState<string | null>(null);
  // Conexiones con una prueba de conectividad o un cambio de entorno en curso.
  const probandoRef = useRef(new Set<string>());
  const marcandoRef = useRef(new Set<string>());

  // Diálogo de estado del sync (solo lectura).
  const [dlgEstadoSync, setDlgEstadoSync] = useState(false);

  const [estadoSyncConfig, setEstadoSyncConfig] = useState<TenantDbConfig | null>(null);

  // ── Pool ──
  const [pool, setPool] = useState<{ pool: Record<string, { readyState: number; nombre: string }>; watchersActivos: string[] } | null>(null);

  const [poolLoading, setPoolLoading] = useState(false);

  const metricasMigracion = useMemo(() => calcularMetricasMigracion(configs, pool), [configs, pool]);

  // ── Scope: solo tenantSuperAdmin puede operar este módulo ──
  // Scope tenantSuperAdmin leído del objeto user en localStorage al montar (no cambia durante la vida de la pantalla).
  const [esSuperAdmin] = useState(leerEsSuperAdminLocal);

  // ── Parametrización de contenedores ──
  const [tenantsDisponibles, setTenantsDisponibles] = useState<TenantDisponible[]>([]);

  const [tenantsLoading, setTenantsLoading] = useState(true);

  const [apisDominios, setApisDominios] = useState<{ iud: string; etiquetas: string; dominio: string }[]>([]);

  // ─── Carga ────────────────────────────────────────────────────────────────

  /** Lee las configuraciones activas; quien la invoque decide si marca `loading` antes. */
  const leerConfigs = useCallback((): Promise<void> => tenantDbService.listarActivos()
    .then((res) => { setConfigs(res?.data ?? []); })
    .catch((err: unknown) => {
      toast.error((err as Error)?.message ?? 'Error cargando configuraciones');
    })
    .finally(() => { setLoading(false); }), []);

  /** Recarga marcando `loading` (acciones). */
  const cargarConfigs = useCallback((): Promise<void> => {
    setLoading(true);
    return leerConfigs();
  }, [leerConfigs]);

  const cargarPool = useCallback(async () => {
    setPoolLoading(true);
    try {
      const res = await tenantDbService.estadoPool();
      setPool({ pool: res.pool ?? {}, watchersActivos: res.watchersActivos ?? [] });
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error cargando pool');
    } finally {
      setPoolLoading(false);
    }
  }, []);

  /** Carga inicial de tenants; `tenantsLoading` nace en true. */
  const cargarTenantsDisponibles = useCallback((): Promise<void> => tenantDbService.listarTenantDisponibles()
    .then((res) => { setTenantsDisponibles(res?.data ?? []); })
    .catch((err: unknown) => {
      toast.error((err as Error)?.message ?? 'Error cargando tenants disponibles');
    })
    .finally(() => { setTenantsLoading(false); }), []);

  const cargarApisDominios = useCallback((): Promise<void> => tenantDbService.listarApisDominios()
    .then((res) => { setApisDominios(Array.isArray(res?.data) ? res.data : []); })
    .catch((err: unknown) => {
      toast.error((err as Error)?.message ?? 'Error cargando dominios');
    }), []);

  const contenedores = useContenedoresTenant({ esSuperAdmin });
  const {
    contenedoresPorTenant, contenedoresVisibles, cargarContenedoresVisibles, dlgParametrizacion, setDlgParametrizacion,
    tenantParaParametrizar, setTenantParaParametrizar, formContenedor, setFormContenedor, nombreContenedorSeleccionado,
    setNombreContenedorSeleccionado, parametrizacionLoading, handleAbrirParametrizacion, contenedoresActualesTenant,
    nombresExistentesTenant, handleCrearContenedor,
  } = contenedores;

  useEffect(() => {
    void leerConfigs();
    void cargarTenantsDisponibles();
    void cargarApisDominios();
  }, [leerConfigs, cargarTenantsDisponibles, cargarApisDominios]);

  /**
   * Cambió una conexión, sincronización o migración en otra sesión: se vuelven a consultar los listados sin
   * indicadores de carga ni avisos. No toca formularios ni la conexión seleccionada en un diálogo.
   */
  useEventoRealtime('tenantDb', () => {
    const conservar = () => { /* se conserva lo que ya está en pantalla */ };
    tenantDbService.listarActivos()
      .then((res) => {
        const lista: TenantDbConfig[] = res?.data ?? [];
        setConfigs(lista);
        // El diálogo de estado es de solo lectura: se actualiza su copia.
        setEstadoSyncConfig((previa) => (previa ? lista.find((c) => c.iud === previa.iud) ?? previa : previa));
      })
      .catch(conservar);
    tenantDbService.listarTenantDisponibles()
      .then((res) => setTenantsDisponibles(res?.data ?? []))
      .catch(conservar);
    if (pool) {
      tenantDbService.estadoPool()
        .then((res) => setPool({ pool: res.pool ?? {}, watchersActivos: res.watchersActivos ?? [] }))
        .catch(conservar);
    }
    if (esSuperAdmin) void cargarContenedoresVisibles({ silent: true });
  });

  const {
    saving, dlgConexion, setDlgConexion, form, setForm, showUri, setShowUri, dialogoConexionModo, setDialogoConexionModo,
    setConfigEditando, dbOptions, setDbOptions, dbLoading, setDbLoading, dbModoNueva, setDbModoNueva, handleGuardarConexion,
    abrirDlgNuevaConexion, abrirDlgEditarConexion, handleSeleccionarEmpresa, handleSeleccionarContenedor,
    configsPadreDelContenedor, debeOcultarSelectorPadre, contenedorSeleccionadoActual,
  } = useConexionTenantDb({ configs, tenantsDisponibles, esSuperAdmin, contenedores, cargarConfigs });

  const {
    syncManualLoading, dlgSyncDatos, setDlgSyncDatos, syncDataTarget, syncDataForm, setSyncDataForm, syncPreview, setSyncPreview,
    syncPreviewLoading, dlgSyncManual, setDlgSyncManual, handleAbrirSyncDatos, handlePreviewSyncDatos, handleEjecutarSyncDatos,
  } = useSincronizacionDatos({ cargarConfigs });

  const {
    tenantSeleccionado, dlgSync, setDlgSync, syncForm, setSyncForm, syncSaving, syncCollections, syncCollectionsLoading,
    syncCollectionBusqueda, setSyncCollectionBusqueda, syncAutoSourceCandidates, syncSourceCandidates, coleccionesYaSincronizadas,
    coleccionesNuevasDetectadas, syncCollectionsFiltradas, abrirDlgSync, cargarColeccionesSync, handleGuardarSync,
    handleGuardarSyncConfig,
  } = useConfiguracionSync({ configs, cargarConfigs, setSyncPreview });

  const {
    dlgSyncMasivo, syncMasivoTarget, syncMasivoItems, syncMasivoBusqueda, setSyncMasivoBusqueda, syncMasivoSeleccionadas,
    setSyncMasivoSeleccionadas, avisoSyncOcultas, setAvisoSyncOcultas, syncMasivoRunning, syncMasivoItemsFiltrados,
    abrirDlgSyncMasivo, iniciarSyncMasivo, cancelarSyncMasivo, cerrarDlgSyncMasivo,
  } = useSincronizacionMasiva({ cargarConfigs });

  const {
    dlgRemoverSync, setDlgRemoverSync, removerSyncTarget, setRemoverSyncTarget, removerSyncDropCollection,
    setRemoverSyncDropCollection, removerSyncLoading, setRemoverSyncLoading, handleRemoverSync, confirmarRemoverSync,
  } = useRemocionSync({ cargarConfigs });

  const {
    expandedRows, syncFiltroPorConfig, setSyncFiltroPorConfig, novedadesPorConfig, novedadesLoadingId,
    handleRevisarNovedades, toggleExpand,
  } = useNovedadesSync();

  const handleDesactivar = async (configId: string) => {
    const confirmacion = await Swal({
      title: '¿Desactivar esta conexión?',
      text: 'Se cerrará el pool del corporativo. Podrás reactivarla creando la conexión de nuevo.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed) return;
    try {
      await tenantDbService.desactivar(configId);
      toast.success('Conexión desactivada');
      void cargarConfigs();
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error desactivando');
    }
  };

  /** Cambia el entorno de una conexión previa confirmación. */
  const handleCambiarEntorno = async (config: TenantDbConfig) => {
    const aProductiva = !config.productivo;
    const confirmacion = await Swal({
      title: aProductiva ? '¿Marcar como PRODUCTIVA?' : '¿Quitar la marca de productiva?',
      text: aProductiva
        ? 'Se apagan sus auto-sync y se bloquea toda escritura de sincronización sobre esta base. No se borra nada.'
        : 'La base volverá a admitir escrituras desde la conexión padre. Hazlo solo si no contiene datos productivos.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, continuar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirmacion.isConfirmed) return;
    const configId = resolverConfigId(config);
    if (marcandoRef.current.has(configId)) return;
    marcandoRef.current.add(configId);
    try {
      const res = await tenantDbService.marcarEntorno(configId, aProductiva);
      toast.success(res.msg);
      await Promise.all([cargarConfigs(), cargarPool()]);
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'No se pudo cambiar el entorno');
    } finally {
      marcandoRef.current.delete(configId);
    }
  };

  // ─── Sync ─────────────────────────────────────────────────────────────────

  const handleProbarConectividad = async (config: TenantDbConfig) => {
    const configId = resolverConfigId(config);
    if (probandoRef.current.has(configId)) return;
    probandoRef.current.add(configId);
    setConnectivityLoadingId(configId);
    try {
      const res = await tenantDbService.migrarSchemas(configId);
      toast.success(res?.msg ?? 'Conectividad validada correctamente');
      await Promise.all([cargarConfigs(), cargarPool()]);
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'No se pudo validar la conectividad de la BD');
    } finally {
      probandoRef.current.delete(configId);
      // Si queda otra prueba en curso, el indicador vuelve a ella.
      setConnectivityLoadingId((actual) => (actual === configId ? Array.from(probandoRef.current).pop() ?? null : actual));
    }
  };

  return {
    navigate,
    metricasMigracion,
    cargarConfigs,
    cargarPool,
    handleGuardarConexion,
    abrirDlgNuevaConexion,
    abrirDlgEditarConexion,
    handleAbrirParametrizacion,
    contenedoresActualesTenant,
    nombresExistentesTenant,
    handleCrearContenedor,
    handleSeleccionarEmpresa,
    handleSeleccionarContenedor,
    configsPadreDelContenedor,
    debeOcultarSelectorPadre,
    contenedorSeleccionadoActual,
    syncAutoSourceCandidates,
    syncSourceCandidates,
    coleccionesYaSincronizadas,
    coleccionesNuevasDetectadas,
    syncCollectionsFiltradas,
    syncMasivoItemsFiltrados,
    handleDesactivar,
    handleCambiarEntorno,
    handleProbarConectividad,
    abrirDlgSync,
    cargarColeccionesSync,
    handleGuardarSync,
    abrirDlgSyncMasivo,
    iniciarSyncMasivo,
    cancelarSyncMasivo,
    cerrarDlgSyncMasivo,
    handleRemoverSync,
    confirmarRemoverSync,
    resolveSourceConfigIdFromCol,
    handleRevisarNovedades,
    handleGuardarSyncConfig,
    handleAbrirSyncDatos,
    handlePreviewSyncDatos,
    handleEjecutarSyncDatos,
    toggleExpand,
    configs,
    loading,
    saving,
    connectivityLoadingId,
    dlgConexion,
    setDlgConexion,
    form,
    setForm,
    showUri,
    setShowUri,
    dialogoConexionModo,
    setDialogoConexionModo,
    setConfigEditando,
    dbOptions,
    setDbOptions,
    dbLoading,
    setDbLoading,
    dbModoNueva,
    setDbModoNueva,
    tenantSeleccionado,
    expandedRows,
    syncFiltroPorConfig,
    setSyncFiltroPorConfig,
    novedadesPorConfig,
    novedadesLoadingId,
    dlgSync,
    setDlgSync,
    syncForm,
    setSyncForm,
    syncSaving,
    syncCollections,
    syncCollectionsLoading,
    syncCollectionBusqueda,
    setSyncCollectionBusqueda,
    syncManualLoading,
    dlgSyncDatos,
    setDlgSyncDatos,
    syncDataTarget,
    syncDataForm,
    setSyncDataForm,
    syncPreview,
    setSyncPreview,
    syncPreviewLoading,
    dlgSyncManual,
    setDlgSyncManual,
    dlgEstadoSync,
    setDlgEstadoSync,
    estadoSyncConfig,
    dlgRemoverSync,
    setDlgRemoverSync,
    removerSyncTarget,
    setRemoverSyncTarget,
    removerSyncDropCollection,
    setRemoverSyncDropCollection,
    removerSyncLoading,
    setRemoverSyncLoading,
    dlgSyncMasivo,
    syncMasivoTarget,
    syncMasivoItems,
    syncMasivoBusqueda,
    setSyncMasivoBusqueda,
    syncMasivoSeleccionadas,
    setSyncMasivoSeleccionadas,
    avisoSyncOcultas,
    setAvisoSyncOcultas,
    syncMasivoRunning,
    pool,
    poolLoading,
    esSuperAdmin,
    tenantsDisponibles,
    tenantsLoading,
    contenedoresPorTenant,
    contenedoresVisibles,
    apisDominios,
    dlgParametrizacion,
    setDlgParametrizacion,
    tenantParaParametrizar,
    setTenantParaParametrizar,
    formContenedor,
    setFormContenedor,
    nombreContenedorSeleccionado,
    setNombreContenedorSeleccionado,
    parametrizacionLoading,
    resolverConfigId,
  };
}

/** Forma del estado y acciones que devuelve `useTenantDbManager` (la usan los componentes de sección). */
export type TenantDbManagerEstado = ReturnType<typeof useTenantDbManager>;
