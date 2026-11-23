import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { tenantDbService, type TenantDbConfig, type TenantDbConfigEditable, type SyncColeccion, type SyncPreview, type SyncNovedadesResultado, type TenantDisponible, type ContenedorParametrizacion } from '../../../../services/tenantDbService';
import { NOMBRE_CONTENEDOR_MANUAL, buildCorporativoMapKey, resolveContenedorId, resolveConfigRefId, resolveTenantDisponibleByCorporativoId, FormConexion, FORM_VACIO, DialogoConexionModo } from './tenantDbManagerTipos';

/**
 * Estado, efectos y acciones de TenantDbManager. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTenantDbManager() {
  // Ruta de nivel superior montada vía rutas dinámicas: se renderiza dentro de un
  // Dialog abierto por defecto (ver return) para heredar el botón "Agrandar" de
  // DialogContent. Al cerrarlo, se navega hacia atrás en el historial.
  const navigate = useNavigate();


  // ── Estado general ──
  const [configs, setConfigs] = useState<TenantDbConfig[]>([]);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [connectivityLoadingId, setConnectivityLoadingId] = useState<string | null>(null);


  // ── Dialog conexión ──
  const [dlgConexion, setDlgConexion] = useState(false);

  const [form, setForm] = useState<FormConexion>(FORM_VACIO);

  const [showUri, setShowUri] = useState(false);

  const [dialogoConexionModo, setDialogoConexionModo] = useState<DialogoConexionModo>('crear');

  const [configEditando, setConfigEditando] = useState<TenantDbConfig | null>(null);


  // ── Bases de datos del cluster ──
  const [dbOptions, setDbOptions] = useState<string[]>([]);

  const [dbLoading, setDbLoading] = useState(false);

  const [dbModoNueva, setDbModoNueva] = useState(false);


  // ── Tenant seleccionado para sync ──
  const [tenantSeleccionado, setTenantSeleccionado] = useState<TenantDbConfig | null>(null);

  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Filtro por nombre de colección en la tabla de sync (una entrada por config, key = cfg.iud)
  const [syncFiltroPorConfig, setSyncFiltroPorConfig] = useState<Record<string, string>>({});

  const [novedadesPorConfig, setNovedadesPorConfig] = useState<Record<string, SyncNovedadesResultado>>({});

  const [novedadesLoadingId, setNovedadesLoadingId] = useState<string | null>(null);


  // ── Dialog sync ──
  const [dlgSync, setDlgSync] = useState(false);

  const [syncForm, setSyncForm] = useState({
    sourceConfigId: '',
    coleccion: '',
    colecciones: [] as string[],
    autoSync: true,
    modo: 'full' as 'full' | 'incremental',
    filtroTexto: '',
  });

  const [syncSaving, setSyncSaving] = useState(false);

  const [syncCollections, setSyncCollections] = useState<string[]>([]);

  const [syncCollectionsLoading, setSyncCollectionsLoading] = useState(false);

  const [syncCollectionBusqueda, setSyncCollectionBusqueda] = useState('');


  // ── Sync manual ──
  const [syncManualLoading, setSyncManualLoading] = useState<string | null>(null); // "tenantId:coleccion"

  const [dlgSyncDatos, setDlgSyncDatos] = useState(false);

  const [syncDataTarget, setSyncDataTarget] = useState<{ config: TenantDbConfig; col: SyncColeccion } | null>(null);

  const [syncDataForm, setSyncDataForm] = useState({
    modo: 'incremental' as 'full' | 'incremental',
    filtroTexto: '',
    selectedIds: [] as string[],
  });

  const [syncPreview, setSyncPreview] = useState<SyncPreview | null>(null);

  const [syncPreviewLoading, setSyncPreviewLoading] = useState(false);

  const [dlgSyncManual, setDlgSyncManual] = useState(false);

  const [dlgEstadoSync, setDlgEstadoSync] = useState(false);

  const [estadoSyncConfig, setEstadoSyncConfig] = useState<TenantDbConfig | null>(null);

  const [dlgRemoverSync, setDlgRemoverSync] = useState(false);

  const [removerSyncTarget, setRemoverSyncTarget] = useState<{ config: TenantDbConfig; coleccion: string } | null>(null);

  const [removerSyncDropCollection, setRemoverSyncDropCollection] = useState(true);

  const [removerSyncLoading, setRemoverSyncLoading] = useState(false);


  // ── Sync masivo (todas las colecciones de una config) ──
  type SyncMasivoItemEstado = 'pendiente' | 'en-proceso' | 'ok' | 'error';

  interface SyncMasivoItem {
    coleccion: string;
    sourceConfigId: string;
    modo: 'full' | 'incremental';
    filtro: Record<string, unknown> | null;
    estado: SyncMasivoItemEstado;
    copiados?: number;
    error?: string;
  }

  const [dlgSyncMasivo, setDlgSyncMasivo] = useState(false);

  const [syncMasivoTarget, setSyncMasivoTarget] = useState<TenantDbConfig | null>(null);

  const [syncMasivoItems, setSyncMasivoItems] = useState<SyncMasivoItem[]>([]);

  const [syncMasivoBusqueda, setSyncMasivoBusqueda] = useState('');

  const [syncMasivoSeleccionadas, setSyncMasivoSeleccionadas] = useState<Set<string>>(new Set());

  // Aviso (en lugar de window.confirm) cuando hay colecciones seleccionadas que el filtro de búsqueda oculta.
  const [avisoSyncOcultas, setAvisoSyncOcultas] = useState<{ ocultas: string[]; visibles: string[]; filtro: string } | null>(null);

  const [syncMasivoRunning, setSyncMasivoRunning] = useState(false);

  const syncMasivoCancelRef = useRef(false);


  // ── Pool ──
  const [pool, setPool] = useState<{ pool: Record<string, { readyState: number; nombre: string }>; watchersActivos: string[] } | null>(null);

  const [poolLoading, setPoolLoading] = useState(false);


  // KPIs de la migración: agregados sobre todas las conexiones/colecciones, no solo el pool en memoria.
  const metricasMigracion = useMemo(() => {
    const coleccionesTodas = configs.flatMap(cfg => cfg.coleccionesSync ?? []);
    const coleccionesActivas = coleccionesTodas.filter(c => c.estado);
    const enVivo = coleccionesActivas.filter(c => c.autoSync).length;
    const ultimoSyncMs = coleccionesActivas.reduce((max, c) => {
      if (!c.ultimoSyncAt) return max;
      const t = new Date(c.ultimoSyncAt).getTime();
      return Number.isFinite(t) && t > max ? t : max;
    }, 0);

    return {
      totalConexiones: configs.length,
      conexionesActivas: configs.filter(c => c.estado).length,
      coleccionesSincronizadas: coleccionesActivas.length,
      enVivo,
      manual: coleccionesActivas.length - enVivo,
      migracionesFallidas: configs.filter(c => c.migrationStatus === 'fallida').length,
      migracionesPendientes: configs.filter(c => c.migrationStatus === 'pendiente' || c.migrationStatus === 'en_proceso').length,
      watchersActivos: pool?.watchersActivos.length ?? 0,
      ultimoSyncAt: ultimoSyncMs ? new Date(ultimoSyncMs) : null,
    };
  }, [configs, pool]);


  // ── Scope: solo tenantSuperAdmin puede operar este módulo ──
  const [esSuperAdmin, setEsSuperAdmin] = useState(false);


  // ── Parametrización de contenedores ──
  const [tenantsDisponibles, setTenantsDisponibles] = useState<TenantDisponible[]>([]);

  const [tenantsLoading, setTenantsLoading] = useState(false);

  const [contenedoresPorTenant, setContenedoresPorTenant] = useState<Map<string, ContenedorParametrizacion[]>>(new Map());

  const [contenedoresVisibles, setContenedoresVisibles] = useState<ContenedorParametrizacion[]>([]);

  const [apisDominios, setApisDominios] = useState<{ iud: string; etiquetas: string; dominio: string }[]>([]);


  // ── Dialog parametrización ──
  const [dlgParametrizacion, setDlgParametrizacion] = useState(false);

  const [tenantParaParametrizar, setTenantParaParametrizar] = useState<TenantDisponible | null>(null);

  const [formContenedor, setFormContenedor] = useState({
    parentContenedorId: '',
    nombre: '',
    apisDominios: '',
    dominioFrontend: '',
    descripcion: '',
  });

  const [nombreContenedorSeleccionado, setNombreContenedorSeleccionado] = useState<string>(NOMBRE_CONTENEDOR_MANUAL);

  const [parametrizacionLoading, setParametrizacionLoading] = useState(false);


  // ─── Carga ────────────────────────────────────────────────────────────────

  const cargarConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tenantDbService.listarActivos();
      setConfigs(res?.data ?? []);
    } catch (err: any) {
      toast.error(err?.message ?? 'Error cargando configuraciones');
    } finally {
      setLoading(false);
    }
  }, []);


  const cargarPool = useCallback(async () => {
    setPoolLoading(true);
    try {
      const res = await tenantDbService.estadoPool();
      setPool({ pool: res.pool ?? {}, watchersActivos: res.watchersActivos ?? [] });
    } catch (err: any) {
      toast.error(err?.message ?? 'Error cargando pool');
    } finally {
      setPoolLoading(false);
    }
  }, []);


  const cargarTenantsDisponibles = useCallback(async () => {
    setTenantsLoading(true);
    try {
      const res = await tenantDbService.listarTenantDisponibles();
      setTenantsDisponibles(res?.data ?? []);
    } catch (err: any) {
      toast.error(err?.message ?? 'Error cargando tenants disponibles');
    } finally {
      setTenantsLoading(false);
    }
  }, []);


  const cargarApisDominios = useCallback(async () => {
    try {
      const res = await tenantDbService.listarApisDominios();
      setApisDominios(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      toast.error(err?.message ?? 'Error cargando dominios');
    }
  }, []);


  const cargarContenedoresTenant = useCallback(async (tenantGlobalId: string, corporativoId?: string) => {
    try {
      if (corporativoId) {
        const porCorporativo = await tenantDbService.obtenerCorporativoConContenedores(corporativoId);
        const contenedoresCorporativo = Array.isArray(porCorporativo?.data?.contenedores)
          ? porCorporativo.data.contenedores
          : [];
        const tenantResuelto = String(porCorporativo?.data?.tenantGlobal?.iud || tenantGlobalId);

        if (contenedoresCorporativo.length > 0) {
          setContenedoresPorTenant((prev) => {
            const next = new Map(prev);
            next.set(tenantGlobalId, contenedoresCorporativo);
            next.set(tenantResuelto, contenedoresCorporativo);
            if (corporativoId) {
              next.set(buildCorporativoMapKey(corporativoId), contenedoresCorporativo);
            }
            return next;
          });
          return;
        }
      }

      // Sin tenantGlobal (empresa aun no vinculada) no hay id valido para previsualizar/listar por tenant.
      if (tenantGlobalId) {
        const preview = await tenantDbService.obtenerTenantConContenedores(tenantGlobalId);
        const contenedoresPreview = Array.isArray(preview?.data?.contenedores)
          ? preview.data.contenedores
          : [];

        if (contenedoresPreview.length > 0) {
          setContenedoresPorTenant((prev) => new Map(prev).set(tenantGlobalId, contenedoresPreview));
          return;
        }

        const listado = await tenantDbService.listarContenedores(tenantGlobalId, true);
        const contenedoresListado = Array.isArray(listado?.data) ? listado.data : [];
        if (contenedoresListado.length > 0) {
          setContenedoresPorTenant((prev) => {
            const next = new Map(prev);
            next.set(tenantGlobalId, contenedoresListado);
            if (corporativoId) {
              next.set(buildCorporativoMapKey(corporativoId), contenedoresListado);
            }
            return next;
          });
          return;
        }
      }

      if (corporativoId) {
        const porCorporativo = await tenantDbService.obtenerCorporativoConContenedores(corporativoId);
        const contenedoresCorporativo = Array.isArray(porCorporativo?.data?.contenedores)
          ? porCorporativo.data.contenedores
          : [];
        setContenedoresPorTenant((prev) => {
          const next = new Map(prev);
          next.set(tenantGlobalId, contenedoresCorporativo);
          next.set(buildCorporativoMapKey(corporativoId), contenedoresCorporativo);
          return next;
        });
        return;
      }

      setContenedoresPorTenant((prev) => {
        const next = new Map(prev);
        next.set(tenantGlobalId, []);
        if (corporativoId) {
          next.set(buildCorporativoMapKey(corporativoId), []);
        }
        return next;
      });
    } catch (err: any) {
      toast.error(err?.message ?? 'Error cargando contenedores');
    }
  }, []);


  const cargarContenedoresVisibles = useCallback(async ({ silent = false }: { silent?: boolean } = {}) => {
    try {
      const res = await tenantDbService.listarContenedoresVisibles();
      const data = Array.isArray(res?.data) ? res.data : [];
      setContenedoresVisibles(data);
      return data;
    } catch (err: any) {
      if (!silent) {
        toast.error(err?.message ?? 'Error cargando contenedores visibles');
      }
      return [];
    }
  }, []);


  useEffect(() => {
    void cargarConfigs();
    void cargarTenantsDisponibles();
    void cargarApisDominios();
  }, [cargarConfigs, cargarTenantsDisponibles, cargarApisDominios]);


  // Verifica scope tenantSuperAdmin desde el objeto user en localStorage
  useEffect(() => {
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) return;
      const u = JSON.parse(userStr) as any;
      const superAdminId =
        u?.tenantSuperAdminId ||
        u?.auth?.tenantScope?.tenantSuperAdminId ||
        '';
      setEsSuperAdmin(!!String(superAdminId).trim());
    } catch { /* parse error */ }
  }, []);


  useEffect(() => {
    if (!esSuperAdmin) {
      setContenedoresVisibles([]);
      return;
    }
    void cargarContenedoresVisibles();
  }, [esSuperAdmin, cargarContenedoresVisibles]);


  // ─── Conexión ─────────────────────────────────────────────────────────────

  const handleGuardar = async () => {
    if (!form.corporativoId || !form.contenedorId || !form.poolName.trim() || !form.mongoUri || !form.dbName) {
      toast.warning('Completa empresa, contenedor y todos los campos obligatorios');
      return;
    }
    setSaving(true);
    try {
      const res = await tenantDbService.guardarConexion({
        configId: form.configId || undefined,
        corporativoId: form.corporativoId,
        contenedorId: form.contenedorId,
        parentTenantDbConfigId: form.parentTenantDbConfigId || null,
        poolName:      form.poolName.trim(),
        mongoUri:      form.mongoUri,
        dbName:        form.dbName,
        urlBase:       form.urlBase || null,
        backupReplicaDbName: form.parentTenantDbConfigId ? (form.backupReplicaDbName?.trim() || null) : null,
      });
      toast.success(res.msg ?? 'Conexión guardada');
      setDlgConexion(false);
      setForm(FORM_VACIO);
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error guardando conexión');
    } finally {
      setSaving(false);
    }
  };


  const handleGuardarConexion = async () => {
    if (dialogoConexionModo !== 'editar') {
      await handleGuardar();
      return;
    }

    await handleGuardar();
    return;

    const tenantGlobalId = String(configEditando?.tenantGlobal || '').trim();
    if (!tenantGlobalId) {
      toast.warning('No se pudo resolver el tenant de esta conexión');
      return;
    }

    setSaving(true);
    try {
      const res = await tenantDbService.actualizarUrlBase(tenantGlobalId, form.urlBase || null);
      toast.success(res.msg ?? 'URL parametrizada actualizada');
      setDlgConexion(false);
      setForm(FORM_VACIO);
      setDialogoConexionModo('crear');
      setConfigEditando(null);
      setDialogoConexionModo('crear');
      setConfigEditando(null);
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error actualizando la URL parametrizada');
    } finally {
      setSaving(false);
    }
  };


  const abrirDlgNuevaConexion = () => {
    setDialogoConexionModo('crear');
    setConfigEditando(null);
    setForm(FORM_VACIO);
    setDbOptions([]);
    setDbModoNueva(false);
    setDlgConexion(true);
  };


  const abrirDlgEditarUrl = (config: TenantDbConfig) => {
    const corporativoId = typeof config.corporativo === 'string'
      ? config.corporativo
      : config.corporativo?.iud ?? '';

    setDialogoConexionModo('editar');
    setConfigEditando(config);
    setShowUri(false);
    setDbOptions([]);
    setDbModoNueva(false);
    setForm({
      configId: config.iud,
      corporativoId,
      contenedorId: resolveContenedorId(config.contenedorId),
      parentTenantDbConfigId: '',
      poolName: config.poolName || '',
      mongoUri: '',
      dbName: config.dbName || '',
      urlBase: config.urlBase || '',
      backupReplicaDbName: config.backupReplicaDbName?.trim() || '',
    });
    setDlgConexion(true);
  };


  const abrirDlgEditarConexion = async (config: TenantDbConfig) => {
    const configId = String(config.iud || '').trim();
    if (!configId) {
      toast.warning('No se pudo resolver la configuración a editar');
      return;
    }

    if (!esSuperAdmin) {
      toast.warning('Solo tenantSuperAdmin puede editar conexiones');
      return;
    }

    setSaving(true);
    try {
      const res = await tenantDbService.obtenerConfigEditable(configId);
      const editable: TenantDbConfigEditable = res.data;
      const corporativoId = typeof editable.corporativo === 'string'
        ? editable.corporativo
        : editable.corporativo?.iud ?? '';

      setDialogoConexionModo('editar');
      setConfigEditando(editable);
      setShowUri(false);
      setDbOptions([]);
      setDbModoNueva(false);
      setForm({
        configId: editable.iud,
        corporativoId,
        contenedorId: resolveContenedorId(editable.contenedorId),
        parentTenantDbConfigId:
          typeof editable.parentTenantDbConfig === 'string'
            ? editable.parentTenantDbConfig
            : editable.parentTenantDbConfig?.iud || editable.parentTenantDbConfig?._id || '',
        poolName: editable.poolName || '',
        mongoUri: editable.mongoUri || '',
        dbName: editable.dbName || '',
        urlBase: editable.urlBase || '',
        backupReplicaDbName: editable.backupReplicaDbName?.trim() || '',
      });
      setDlgConexion(true);
      toast.info(`Conexión temporal cargada para edición: ${editable.poolName || editable.dbName}`);
    } catch (err: any) {
      toast.error(err?.message ?? 'No se pudo cargar la conexión editable');
    } finally {
      setSaving(false);
    }
  };


  const handleAbrirParametrizacion = (tenant: TenantDisponible) => {
    setTenantParaParametrizar(tenant);
    setFormContenedor({ parentContenedorId: '', nombre: '', apisDominios: '', dominioFrontend: '', descripcion: '' });
    setNombreContenedorSeleccionado(NOMBRE_CONTENEDOR_MANUAL);
    setDlgParametrizacion(true);
  };


  // useMemo: evita que estos arrays cambien de referencia en cada render — si no,
  // el useEffect de abajo (que los lista como dependencia) se dispara en bucle infinito
  // cada vez que cargarContenedoresVisibles/cargarContenedoresTenant actualizan el estado.
  const contenedoresActualesTenant = useMemo(() => (
    tenantParaParametrizar
      ? (
        contenedoresVisibles.length > 0
          ? contenedoresVisibles
          : (
            contenedoresPorTenant.get(tenantParaParametrizar.iud)
            ?? contenedoresPorTenant.get(buildCorporativoMapKey(tenantParaParametrizar.corporativo?.iud))
            ?? []
          )
      )
      : []
  ), [tenantParaParametrizar, contenedoresVisibles, contenedoresPorTenant]);


  const nombresExistentesTenant = useMemo(() => Array.from(
    new Set(
      contenedoresActualesTenant
        .map((c) => String(c.nombre || '').trim())
        .filter(Boolean)
    )
  ), [contenedoresActualesTenant]);


  // Dispara el fetch SOLO cuando se abre el modal o cambia el tenant seleccionado.
  // No depende de los datos que el propio fetch produce (contenedoresVisibles/contenedoresPorTenant
  // cambian de referencia en cada respuesta, aunque el contenido sea el mismo) — si esos datos
  // estuvieran en las dependencias, cada respuesta dispararía el efecto de nuevo (bucle infinito).
  useEffect(() => {
    if (!dlgParametrizacion || !tenantParaParametrizar) return;

    void (async () => {
      const visibles = await cargarContenedoresVisibles({ silent: true });
      if (Array.isArray(visibles) && visibles.length > 0) {
        return;
      }

      await cargarContenedoresTenant(tenantParaParametrizar.iud, tenantParaParametrizar.corporativo?.iud);
    })();
  }, [dlgParametrizacion, tenantParaParametrizar, cargarContenedoresVisibles, cargarContenedoresTenant]);


  // Reacciona a los datos ya cargados (autoseleccionar nombre de contenedor) sin volver a pedirlos.
  useEffect(() => {
    if (!dlgParametrizacion || !tenantParaParametrizar) return;

    if (nombresExistentesTenant.length === 1 && !formContenedor.nombre.trim()) {
      const unicoNombre = nombresExistentesTenant[0];
      setNombreContenedorSeleccionado(unicoNombre);
      setFormContenedor((prev) => ({ ...prev, nombre: unicoNombre }));
      return;
    }

    if (nombresExistentesTenant.length > 1 && !nombresExistentesTenant.includes(nombreContenedorSeleccionado)) {
      setNombreContenedorSeleccionado('');
    }
  }, [
    dlgParametrizacion,
    tenantParaParametrizar,
    nombresExistentesTenant,
    nombreContenedorSeleccionado,
    formContenedor.nombre,
    contenedoresActualesTenant,
  ]);


  const handleCrearContenedor = async () => {
    if (!tenantParaParametrizar || !formContenedor.nombre.trim() || !formContenedor.apisDominios.trim()) {
      toast.warning('Completa el nombre y ambos dominios (APIs y Frontend)');
      return;
    }

    setParametrizacionLoading(true);
    try {
      await tenantDbService.crearContenedor(tenantParaParametrizar.corporativo?.iud || '', {
        nombre: formContenedor.nombre,
        apisDominios: formContenedor.apisDominios,
        parentContenedorId: formContenedor.parentContenedorId || undefined,
        dominioFrontend: formContenedor.dominioFrontend || undefined,
        descripcion: formContenedor.descripcion || undefined,
      });

      toast.success('Contenedor creado exitosamente');
      setFormContenedor({ parentContenedorId: '', nombre: '', apisDominios: '', dominioFrontend: '', descripcion: '' });
      setNombreContenedorSeleccionado(NOMBRE_CONTENEDOR_MANUAL);
      const visibles = await cargarContenedoresVisibles({ silent: true });
      if (!Array.isArray(visibles) || visibles.length === 0) {
        void cargarContenedoresTenant(tenantParaParametrizar.iud, tenantParaParametrizar.corporativo?.iud);
      }
    } catch (err: any) {
      toast.error(err?.message ?? 'Error creando contenedor');
    } finally {
      setParametrizacionLoading(false);
    }
  };


  const handleSeleccionarEmpresa = (corporativoId: string) => {
    setForm(f => ({ ...f, corporativoId, contenedorId: '', parentTenantDbConfigId: '', urlBase: '', poolName: '', dbName: '', backupReplicaDbName: '' }));
    setDbOptions([]);
    setDbModoNueva(false);
    if (!corporativoId) return;
    if (esSuperAdmin) {
      void cargarContenedoresVisibles({ silent: true });
    }
    const tenantGlobalId = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, corporativoId)?.iud ?? '';
    // Siempre recargar al cambiar empresa — limpia caché anterior
    if (tenantGlobalId) {
      setContenedoresPorTenant(prev => {
        const next = new Map(prev);
        next.delete(tenantGlobalId);
        return next;
      });
      void cargarContenedoresTenant(tenantGlobalId, corporativoId);
    }

    // Pre-cargar poolName y dbName si ya tiene config guardada
    const configExistente = configs.find(c => {
      const cid = typeof c.corporativo === 'string' ? c.corporativo : c.corporativo?.iud;
      return cid === corporativoId;
    });
    if (configExistente) {
      setForm(f => ({
        ...f,
        poolName: configExistente.poolName ?? '',
        dbName: configExistente.dbName ?? '',
      }));
    }
  };


  const handleSeleccionarContenedor = (contenedor: ContenedorParametrizacion) => {
    setForm(f => ({
      ...f,
      contenedorId: contenedor.iud,
      urlBase: contenedor.dominioFrontend || contenedor.apisDominios?.dominio || f.urlBase,
    }));
  };


  const configsJerarquicasEmpresa = configs.filter((cfg) => {
    const cid = typeof cfg.corporativo === 'string' ? cfg.corporativo : cfg.corporativo?.iud;
    return cid === form.corporativoId && cfg.iud !== form.configId;
  });


  const configsPadreDelContenedor = configsJerarquicasEmpresa.filter((cfg) => {
    const contenedorCfgId = resolveContenedorId(cfg.contenedorId);
    return !!form.contenedorId && contenedorCfgId === form.contenedorId;
  });


  const debeOcultarSelectorPadre =
    !!form.contenedorId && configsPadreDelContenedor.length === 1;


  const contenedorSeleccionadoActual =
    contenedoresVisibles.find((item) => item.iud === form.contenedorId)
    || Array.from(contenedoresPorTenant.values()).flat().find((item) => item.iud === form.contenedorId)
    || null;


  const syncAutoSourceCandidates = tenantSeleccionado
    ? (() => {
        const currentId = resolverConfigId(tenantSeleccionado);
        const ids = new Set<string>();
        const parentId = resolveConfigRefId(tenantSeleccionado.parentTenantDbConfig);
        const rootId = resolveConfigRefId(tenantSeleccionado.rootTenantDbConfig);
        if (parentId && parentId !== currentId) ids.add(parentId);
        if (rootId && rootId !== currentId) ids.add(rootId);

        return Array.from(ids)
          .map((id) => configs.find((cfg) => resolverConfigId(cfg) === id))
          .filter((cfg): cfg is TenantDbConfig => Boolean(cfg));
      })()
    : [];


  const syncSourceCandidates = tenantSeleccionado
    ? configs.filter(
        (cfg) => cfg.estado && resolverConfigId(cfg) !== resolverConfigId(tenantSeleccionado),
      )
    : [];


  // Colecciones que YA están guardadas en el sync de este tenant (para diferenciar "lo existente" de "lo nuevo").
  const coleccionesYaSincronizadas = new Set(
    (tenantSeleccionado?.coleccionesSync ?? [])
      .filter((c) => c.estado)
      .map((c) => c.coleccion)
  );

  const coleccionesNuevasDetectadas = syncCollections.filter((c) => !coleccionesYaSincronizadas.has(c));

  const syncCollectionsFiltradas = syncCollectionBusqueda.trim()
    ? syncCollections.filter((c) => c.toLowerCase().includes(syncCollectionBusqueda.trim().toLowerCase()))
    : syncCollections;


  const syncMasivoItemsFiltrados = syncMasivoBusqueda.trim()
    ? syncMasivoItems.filter((item) => item.coleccion.toLowerCase().includes(syncMasivoBusqueda.trim().toLowerCase()))
    : syncMasivoItems;


  useEffect(() => {
    if (!form.contenedorId) {
      if (form.parentTenantDbConfigId) {
        setForm((prev) => ({ ...prev, parentTenantDbConfigId: '', backupReplicaDbName: '' }));
      }
      return;
    }

    if (configsPadreDelContenedor.length === 1) {
      const unicoPadre = configsPadreDelContenedor[0].iud;
      if (form.parentTenantDbConfigId !== unicoPadre) {
        setForm((prev) => ({ ...prev, parentTenantDbConfigId: unicoPadre }));
      }
      return;
    }

    const padreSigueSiendoValido = configsPadreDelContenedor.some((cfg) => cfg.iud === form.parentTenantDbConfigId);
    if (form.parentTenantDbConfigId && !padreSigueSiendoValido) {
      setForm((prev) => ({ ...prev, parentTenantDbConfigId: '', backupReplicaDbName: '' }));
    }
  }, [form.contenedorId, form.parentTenantDbConfigId, configsPadreDelContenedor]);


  useEffect(() => {
    if (!form.corporativoId || tenantsDisponibles.length === 0) return;

    const tenantSeleccionado = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, form.corporativoId);
    if (!tenantSeleccionado?.iud) return;

    void cargarContenedoresTenant(tenantSeleccionado.iud, tenantSeleccionado.corporativo?.iud);
  }, [form.corporativoId, tenantsDisponibles, cargarContenedoresTenant]);


  useEffect(() => {
    if (!form.corporativoId) return;

    const tenantSeleccionado = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, form.corporativoId);
    if (!tenantSeleccionado?.iud) return;

    const contenedores = contenedoresPorTenant.get(tenantSeleccionado.iud) ?? [];

    if (contenedores.length === 1 && form.contenedorId !== contenedores[0].iud) {
      handleSeleccionarContenedor(contenedores[0]);
      return;
    }

    if (contenedores.length > 1 && form.contenedorId) {
      const existeSeleccionado = contenedores.some((contenedor) => contenedor.iud === form.contenedorId);
      if (!existeSeleccionado) {
        setForm((prev) => ({ ...prev, contenedorId: '', urlBase: '' }));
      }
    }
  }, [form.corporativoId, form.contenedorId, tenantsDisponibles, contenedoresPorTenant]);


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
    } catch (err: any) {
      toast.error(err?.message ?? 'Error desactivando');
    }
  };


  // ─── Sync ─────────────────────────────────────────────────────────────────

  const handleProbarConectividad = async (config: TenantDbConfig) => {
    const configId = resolverConfigId(config);
    setConnectivityLoadingId(configId);
    try {
      const res = await tenantDbService.migrarSchemas(configId);
      toast.success(res?.msg ?? 'Conectividad validada correctamente');
      await Promise.all([cargarConfigs(), cargarPool()]);
    } catch (err: any) {
      toast.error(err?.message ?? 'No se pudo validar la conectividad de la BD');
    } finally {
      setConnectivityLoadingId(null);
    }
  };


  function resolverConfigId(config: TenantDbConfig): string {
    return config.iud;
  }


  const abrirEstadoSync = async (config: TenantDbConfig) => {
    setEstadoSyncConfig(config);
    setDlgEstadoSync(true);
    await cargarPool();
  };


  const abrirDlgSync = (config: TenantDbConfig) => {
    const currentId = resolverConfigId(config);
    const sourcePreferido =
      resolveConfigRefId(config.parentTenantDbConfig)
      || resolveConfigRefId(config.rootTenantDbConfig)
      || '';
    const sourceInicial = configs.some(
      (cfg) => resolverConfigId(cfg) === sourcePreferido && cfg.estado && sourcePreferido !== currentId
    ) ? sourcePreferido : '';
    setTenantSeleccionado(config);
    setSyncCollections([]);
    setSyncCollectionBusqueda('');
    setSyncPreview(null);
    setSyncForm({
      sourceConfigId: String(sourceInicial || ''),
      coleccion: '',
      colecciones: [],
      autoSync: true,
      modo: 'full',
      filtroTexto: '',
    });
    setDlgSync(true);
  };


  const parseSyncFiltro = (rawInput: string) => {
    const raw = String(rawInput || '').trim();
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error('El filtro JSON no es valido');
    }
  };


  const cargarColeccionesSync = useCallback(async (targetConfigId: string, sourceConfigId: string) => {
    if (!targetConfigId || !sourceConfigId) {
      setSyncCollections([]);
      return;
    }
    setSyncCollectionsLoading(true);
    try {
      const res = await tenantDbService.listarColeccionesSyncDisponibles(targetConfigId, sourceConfigId);
      setSyncCollections(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      setSyncCollections([]);
      toast.error(err?.message ?? 'No se pudieron cargar las colecciones del padre');
    } finally {
      setSyncCollectionsLoading(false);
    }
  }, []);


  const handlePreviewSync = async () => {
    if (!tenantSeleccionado || !syncForm.sourceConfigId || !syncForm.coleccion) {
      toast.warning('Selecciona conexión padre y colección');
      return;
    }

    setSyncPreviewLoading(true);
    try {
      const filtro = parseSyncFiltro(syncForm.filtroTexto);
      const res = await tenantDbService.previewSync(resolverConfigId(tenantSeleccionado), {
        sourceConfigId: syncForm.sourceConfigId,
        coleccion: syncForm.coleccion,
        modo: syncForm.modo,
        filtro,
      });
      setSyncPreview(res.data);
      toast.success('Preview generado');
    } catch (err: any) {
      toast.error(err?.message ?? 'No se pudo generar el preview');
    } finally {
      setSyncPreviewLoading(false);
    }
  };


  const handleGuardarSync = async () => {
    if (!tenantSeleccionado || !syncForm.sourceConfigId || !syncForm.coleccion) {
      toast.warning('Nombre de colección obligatorio');
      return;
    }
    setSyncSaving(true);
    const id = resolverConfigId(tenantSeleccionado);
    try {
      const filtro = parseSyncFiltro(syncForm.filtroTexto);
      const res = await tenantDbService.configurarSync(id, {
        sourceConfigId: syncForm.sourceConfigId,
        coleccion: syncForm.coleccion,
        autoSync: syncForm.autoSync,
        modo: syncForm.modo,
        filtro,
      });
      toast.success(res.msg ?? 'Sync configurado');
      setDlgSync(false);
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error configurando sync');
    } finally {
      setSyncSaving(false);
    }
  };


  const handleSyncManual = async (config: TenantDbConfig, col: SyncColeccion) => {
    const id = resolverConfigId(config);
    const key = `${id}:${col.coleccion}`;
    setSyncManualLoading(key);
    try {
      const sourceConfigId = typeof col.sourceConfigId === 'string'
        ? col.sourceConfigId
        : col.sourceConfigId?.iud || col.sourceConfigId?._id || '';
      const res = await tenantDbService.ejecutarSync(id, {
        sourceConfigId,
        coleccion: col.coleccion,
        modo: col.modo,
        filtro: col.filtro,
      });
      toast.success(`Sync completado: ${res.data?.copiados ?? 0} documentos copiados`);
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error ejecutando sync');
    } finally {
      setSyncManualLoading(null);
    }
  };


  const abrirDlgSyncMasivo = (config: TenantDbConfig) => {
    // Filtra nombres vacíos y duplicados: hay configs legacy con entradas corruptas en
    // coleccionesSync (ver el bug de coleccionesSync:null ya corregido en backend) que
    // podían dejar más de una entrada con el mismo nombre de colección.
    const vistos = new Set<string>();
    const colsActivas = (config.coleccionesSync ?? []).filter((c) => {
      if (!c.estado) return false;
      const nombre = String(c.coleccion || '').trim();
      if (!nombre || vistos.has(nombre)) return false;
      vistos.add(nombre);
      return true;
    });
    if (!colsActivas.length) {
      toast.warning('No hay colecciones sincronizadas para sincronizar');
      return;
    }
    setSyncMasivoTarget(config);
    setSyncMasivoBusqueda('');
    // Arranca sin nada marcado: el usuario elige explícitamente (check individual
    // o el check del encabezado para "todas") qué colecciones entran en la corrida.
    setSyncMasivoSeleccionadas(new Set());
    setSyncMasivoItems(colsActivas.map((col) => ({
      coleccion: col.coleccion,
      sourceConfigId: resolveSourceConfigIdFromCol(col),
      modo: col.modo,
      filtro: col.filtro,
      estado: 'pendiente',
    })));
    syncMasivoCancelRef.current = false;
    setDlgSyncMasivo(true);
  };


  // Sincroniza cada colección con su propia llamada a /ejecutar (misma ruta que usa
  // el botón individual "Sincronizar datos"), en secuencia, actualizando el estado
  // por fila para que el modal muestre el progreso en vivo. Un fallo en una colección
  // no detiene el resto: cada una es independiente (su propia transacción en el backend).
  // Sigue corriendo aunque el usuario cierre el modal (cerrar no cancela, solo oculta) —
  // el progreso se ve igual via el toast con contador en vivo.
  // `coleccionesElegidas` permite ejecutar solo un subconjunto (p. ej. únicamente las visibles con el filtro).
  // `confirmado` omite el aviso de colecciones ocultas porque el usuario ya decidió en el diálogo.
  const iniciarSyncMasivo = async (opciones: { coleccionesElegidas?: Set<string>; confirmado?: boolean } = {}) => {
    if (!syncMasivoTarget || syncMasivoRunning) return;
    const aEjecutar = opciones.coleccionesElegidas ?? syncMasivoSeleccionadas;
    if (aEjecutar.size === 0) {
      toast.warning('Selecciona al menos una colección para sincronizar');
      return;
    }
    // Si hay un filtro activo, evita sorpresas: avisa cuando la corrida incluye
    // colecciones seleccionadas que quedaron fuera de lo que se ve ahora mismo.
    if (!opciones.confirmado && syncMasivoBusqueda.trim()) {
      const visibles = syncMasivoItemsFiltrados.map((it) => it.coleccion).filter((c) => syncMasivoSeleccionadas.has(c));
      const ocultas = [...syncMasivoSeleccionadas].filter((c) => !visibles.includes(c)).sort();
      if (ocultas.length > 0) {
        setAvisoSyncOcultas({ ocultas, visibles, filtro: syncMasivoBusqueda.trim() });
        return;
      }
    }
    setAvisoSyncOcultas(null);
    const id = resolverConfigId(syncMasivoTarget);
    const total = aEjecutar.size;
    syncMasivoCancelRef.current = false;
    setSyncMasivoRunning(true);

    const toastId = toast.loading(`Sincronizando: 0/${total} colecciones`);
    let hechas = 0;
    let fallidas = 0;

    for (let i = 0; i < syncMasivoItems.length; i += 1) {
      if (syncMasivoCancelRef.current) break;
      const item = syncMasivoItems[i];
      if (!aEjecutar.has(item.coleccion)) continue;
      if (!item.sourceConfigId) {
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'error', error: 'Sin conexión padre/origen resuelta' }
          : it));
        fallidas += 1;
        toast.update(toastId, { render: `Sincronizando: ${hechas + fallidas}/${total} colecciones (${fallidas} con error)` });
        continue;
      }

      setSyncMasivoItems(prev => prev.map((it, idx) => idx === i ? { ...it, estado: 'en-proceso' } : it));
      try {
        const res = await tenantDbService.ejecutarSync(id, {
          sourceConfigId: item.sourceConfigId,
          coleccion: item.coleccion,
          modo: item.modo,
          filtro: item.filtro,
        });
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'ok', copiados: res.data?.copiados ?? 0 }
          : it));
        hechas += 1;
      } catch (err: any) {
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'error', error: err?.message ?? 'Error ejecutando sync' }
          : it));
        fallidas += 1;
      }
      toast.update(toastId, {
        render: `Sincronizando: ${hechas + fallidas}/${total} colecciones${fallidas ? ` (${fallidas} con error)` : ''}`,
      });
    }

    const cancelado = syncMasivoCancelRef.current;
    toast.update(toastId, {
      render: cancelado
        ? `Cancelado: ${hechas + fallidas}/${total} colecciones procesadas (${fallidas} con error)`
        : fallidas > 0
          ? `Listo con errores: ${hechas}/${total} colecciones, ${fallidas} fallaron`
          : `Sincronización completa: ${hechas}/${total} colecciones`,
      type: cancelado ? 'warning' : fallidas > 0 ? 'warning' : 'success',
      isLoading: false,
      autoClose: 6000,
    });

    setSyncMasivoRunning(false);
    void cargarConfigs();
  };


  const cancelarSyncMasivo = () => {
    syncMasivoCancelRef.current = true;
  };


  // Cerrar el modal NO cancela el proceso: solo lo oculta. La sincronización sigue
  // corriendo en segundo plano (el estado vive en el componente, no en el modal) y el
  // usuario puede seguir usando el resto de la pantalla mientras tanto.
  const cerrarDlgSyncMasivo = () => {
    setDlgSyncMasivo(false);
    if (!syncMasivoRunning) {
      setSyncMasivoTarget(null);
      setSyncMasivoItems([]);
    }
  };


  const handleRemoverSyncLegacy = async (config: TenantDbConfig, coleccion: string) => {
    if (!window.confirm(`¿Remover "${coleccion}" del sync?`)) return;
    const id = resolverConfigId(config);
    try {
      await tenantDbService.removerSync(id, coleccion);
      toast.success('Colección removida del sync');
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error removiendo sync');
    }
  };


  const handleRemoverSync = (config: TenantDbConfig, coleccion: string) => {
    setRemoverSyncTarget({ config, coleccion });
    setRemoverSyncDropCollection(true);
    setDlgRemoverSync(true);
  };


  const confirmarRemoverSync = async () => {
    if (!removerSyncTarget) return;
    const id = resolverConfigId(removerSyncTarget.config);
    setRemoverSyncLoading(true);
    try {
      await tenantDbService.removerSync(id, removerSyncTarget.coleccion, {
        dropCollection: removerSyncDropCollection,
      });
      toast.success(
        removerSyncDropCollection
          ? 'Sync removida en master; datos borrados en la BD hija (coleccion eliminada o vaciada)'
          : 'Solo se quito la sync en master; los datos siguen en la BD hija'
      );
      setDlgRemoverSync(false);
      setRemoverSyncTarget(null);
      void cargarConfigs();
    } catch (err: any) {
      toast.error(err?.message ?? 'Error removiendo sync');
    } finally {
      setRemoverSyncLoading(false);
    }
  };


  const resolveSourceConfigIdFromCol = (col: SyncColeccion): string => {
    if (typeof col.sourceConfigId === 'string') return col.sourceConfigId;
    return col.sourceConfigId?.iud || col.sourceConfigId?._id || '';
  };


  const handleRevisarNovedades = async (config: TenantDbConfig) => {
    const configId = resolverConfigId(config);
    const primeraSyncActiva = (config.coleccionesSync || []).find((item) => item.estado);
    const sourceConfigId = primeraSyncActiva
      ? resolveSourceConfigIdFromCol(primeraSyncActiva)
      : resolveConfigRefId(config.parentTenantDbConfig) || resolveConfigRefId(config.rootTenantDbConfig);

    if (!sourceConfigId) {
      toast.warning('La conexión destino no tiene un origen configurado para revisar novedades');
      return;
    }

    setNovedadesLoadingId(configId);
    try {
      const response = await tenantDbService.revisarNovedades(configId, sourceConfigId);
      setNovedadesPorConfig((prev) => ({ ...prev, [configId]: response.data }));
      if (response.data.totalPendientes > 0) {
        toast.info(response.msg);
      } else {
        toast.success('Todas las colecciones están actualizadas');
      }
      setExpandedRows((prev) => new Set(prev).add(config.iud));
    } catch (error: any) {
      toast.error(error?.message ?? 'No se pudieron revisar las novedades');
    } finally {
      setNovedadesLoadingId(null);
    }
  };


  const handleGuardarSyncConfig = async () => {
    if (!tenantSeleccionado || !syncForm.sourceConfigId) {
      toast.warning('Selecciona la conexion padre');
      return;
    }

    const targetConfigId = resolverConfigId(tenantSeleccionado);
    let coleccionesObjetivo = [...syncForm.colecciones];
    let omitidasPorExistentes = 0;

    // Fase de resolución (rápida, una sola petición): sí se espera con el modal abierto,
    // para poder avisar si no hay nada que configurar antes de cerrarlo.
    setSyncSaving(true);
    try {
      if (syncForm.modo === 'full') {
        let disponibles = syncCollections;
        if (!disponibles.length) {
          const res = await tenantDbService.listarColeccionesSyncDisponibles(targetConfigId, syncForm.sourceConfigId);
          disponibles = Array.isArray(res.data) ? res.data : [];
          setSyncCollections(disponibles);
        }
        // Full = "traer lo nuevo del padre": valida contra lo ya guardado y NO reprocesa
        // lo existente (evita reiniciar watchers y resetear el preview de 200+ colecciones).
        const yaSincronizadas = new Set(
          (tenantSeleccionado.coleccionesSync ?? []).filter((c) => c.estado).map((c) => c.coleccion)
        );
        coleccionesObjetivo = disponibles.filter((c) => !yaSincronizadas.has(c));
        omitidasPorExistentes = disponibles.length - coleccionesObjetivo.length;
      }

      coleccionesObjetivo = Array.from(new Set(coleccionesObjetivo.filter(Boolean)));
      if (!coleccionesObjetivo.length) {
        toast.warning(
          syncForm.modo === 'full'
            ? (omitidasPorExistentes > 0
              ? `No hay colecciones nuevas en la BD padre; ya tienes las ${omitidasPorExistentes} sincronizadas.`
              : 'No se encontraron colecciones en la BD padre')
            : 'Selecciona una o varias colecciones'
        );
        return;
      }
    } catch (err: any) {
      toast.error(err?.message ?? 'Error resolviendo colecciones a sincronizar');
      return;
    } finally {
      setSyncSaving(false);
    }

    // A partir de aquí puede ser lento (una petición por colección, con creación de
    // watcher incluida) — cerramos el modal para no bloquear el formulario y avisamos
    // el avance con un toast en vivo en vez de dejar el botón girando en silencio.
    setDlgSync(false);
    setSyncCollections([]);
    setSyncPreview(null);

    const total = coleccionesObjetivo.length;
    const toastId = toast.loading(`Configurando sincronización: 0/${total} colecciones`);
    let hechas = 0;
    let fallidas = 0;

    for (const coleccion of coleccionesObjetivo) {
      try {
        await tenantDbService.configurarSync(targetConfigId, {
          sourceConfigId: syncForm.sourceConfigId,
          coleccion,
          autoSync: syncForm.autoSync,
          modo: syncForm.modo,
          filtro: null,
        });
        await tenantDbService.ejecutarSync(targetConfigId, {
          sourceConfigId: syncForm.sourceConfigId,
          coleccion,
          modo: syncForm.modo,
          filtro: null,
          selectedIds: null,
        });
        hechas += 1;
      } catch {
        fallidas += 1;
      }
      toast.update(toastId, {
        render: `Configurando sincronización: ${hechas + fallidas}/${total} colecciones${fallidas ? ` (${fallidas} con error)` : ''}`,
      });
    }

    toast.update(toastId, {
      render: fallidas > 0
        ? `Listo con errores: ${hechas}/${total} colecciones configuradas, ${fallidas} fallaron`
        : `Se configuraron y sincronizaron ${hechas} colecciones${omitidasPorExistentes > 0 ? ` (${omitidasPorExistentes} ya estaban sincronizadas)` : ''}`,
      type: fallidas > 0 ? 'warning' : 'success',
      isLoading: false,
      autoClose: 6000,
    });
    void cargarConfigs();
  };


  const handleAbrirSyncDatos = (config: TenantDbConfig, col: SyncColeccion) => {
    setSyncDataTarget({ config, col });
    setSyncDataForm({
      modo: (col.modo || 'incremental') as 'full' | 'incremental',
      filtroTexto: col.filtro ? JSON.stringify(col.filtro, null, 2) : '',
      selectedIds: [],
    });
    setSyncPreview(null);
    setDlgSyncDatos(true);
  };


  const handlePreviewSyncDatos = async (modoOverride?: 'full' | 'incremental') => {
    if (!syncDataTarget) {
      toast.warning('Selecciona una sincronizacion');
      return;
    }

    const targetConfigId = resolverConfigId(syncDataTarget.config);
    const sourceConfigId = resolveSourceConfigIdFromCol(syncDataTarget.col);
    if (!sourceConfigId) {
      toast.warning('No se pudo resolver la conexion padre');
      return;
    }

    const modoActual = modoOverride ?? syncDataForm.modo;
    setSyncPreviewLoading(true);
    try {
      const filtro = parseSyncFiltro(syncDataForm.filtroTexto);
      const res = await tenantDbService.previewSync(targetConfigId, {
        sourceConfigId,
        coleccion: syncDataTarget.col.coleccion,
        modo: modoActual,
        filtro,
        selectedIds: modoActual === 'incremental' ? syncDataForm.selectedIds : null,
      });
      setSyncPreview(res.data);
      toast.success('Preview generado');
    } catch (err: any) {
      toast.error(err?.message ?? 'No se pudo generar el preview');
    } finally {
      setSyncPreviewLoading(false);
    }
  };


  const handleEjecutarSyncDatos = async () => {
    if (!syncDataTarget) {
      toast.warning('Selecciona una sincronizacion');
      return;
    }

    const targetConfigId = resolverConfigId(syncDataTarget.config);
    const sourceConfigId = resolveSourceConfigIdFromCol(syncDataTarget.col);
    if (!sourceConfigId) {
      toast.warning('No se pudo resolver la conexion padre');
      return;
    }

    let filtro: Record<string, unknown> | null;
    try {
      filtro = parseSyncFiltro(syncDataForm.filtroTexto);
    } catch (err: any) {
      toast.error(err?.message ?? 'Filtro invalido');
      return;
    }

    const coleccion = syncDataTarget.col.coleccion;
    const key = `${targetConfigId}:${coleccion}`;

    // La sincronización de una sola colección ya puede tardar varios segundos (watcher,
    // escritura transaccional) — cerramos el modal y avisamos por toast al terminar, en
    // vez de dejar el formulario bloqueado esperando la respuesta.
    setDlgSyncDatos(false);
    setSyncPreview(null);
    setSyncManualLoading(key);

    const toastId = toast.loading(`Sincronizando "${coleccion}"...`);
    try {
      const res = await tenantDbService.ejecutarSync(targetConfigId, {
        sourceConfigId,
        coleccion,
        modo: syncDataForm.modo,
        filtro,
        selectedIds: syncDataForm.modo === 'incremental' ? syncDataForm.selectedIds : null,
      });
      toast.update(toastId, {
        render: `Sync completado (${coleccion}): ${res.data?.copiados ?? 0} documentos copiados`,
        type: 'success',
        isLoading: false,
        autoClose: 5000,
      });
      void cargarConfigs();
    } catch (err: any) {
      toast.update(toastId, {
        render: err?.message ?? `Error ejecutando sincronización de "${coleccion}"`,
        type: 'error',
        isLoading: false,
        autoClose: 8000,
      });
    } finally {
      setSyncManualLoading(null);
    }
  };


  const toggleExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };


  useEffect(() => {
    if (!dlgSync || !tenantSeleccionado) return;
    void cargarColeccionesSync(resolverConfigId(tenantSeleccionado), syncForm.sourceConfigId);
  }, [dlgSync, tenantSeleccionado, syncForm.sourceConfigId, cargarColeccionesSync]);


  useEffect(() => {
    if (!dlgSync || !tenantSeleccionado) return;
    if (syncForm.sourceConfigId) return;
    if (syncAutoSourceCandidates.length !== 1) return;

    const unicoOrigen = resolverConfigId(syncAutoSourceCandidates[0]);
    setSyncForm((prev) => ({ ...prev, sourceConfigId: unicoOrigen }));
  }, [dlgSync, tenantSeleccionado, syncForm.sourceConfigId, syncAutoSourceCandidates]);


  useEffect(() => {
    if (!dlgSync || !tenantSeleccionado) return;
    if (!syncForm.sourceConfigId) return;

    const sourceValido = syncSourceCandidates.some(
      (cfg) => resolverConfigId(cfg) === syncForm.sourceConfigId
    );

    if (!sourceValido) {
      setSyncForm((prev) => ({ ...prev, sourceConfigId: '', coleccion: '', colecciones: [] }));
      setSyncCollections([]);
      setSyncPreview(null);
    }
  }, [dlgSync, tenantSeleccionado, syncForm.sourceConfigId, syncSourceCandidates]);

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
