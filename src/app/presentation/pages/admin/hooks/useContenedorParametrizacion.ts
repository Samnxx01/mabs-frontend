import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import { type Contenedor, type CrearContenedorPayload, type Dominio, type GuardarConexionPayload, type TenantDbConfig, type TenantDisponible, contenedorService, dbConfigService, listarDominios } from '@/app/services/contenedorParametrizacionService';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { useDominiosRealtime } from '@/app/realtime/useDominiosRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { toSlug, resolveId, ContenedorForm, CONTENEDOR_EMPTY, DbForm, DB_EMPTY } from './contenedorParametrizacionTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de ContenedorParametrizacion. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useContenedorParametrizacion() {
  // Datos maestros
  const [tenants, setTenants] = useState<TenantDisponible[]>([]);

  // Sin filtrar por tenantGlobal (a diferencia de `tenants`): incluye toda empresa aunque
  // todavía no tenga tenantGlobal vinculado, para la tabla "Perfiles corporativos".
  const [todosCorporativos, setTodosCorporativos] = useState<TenantDisponible[]>([]);

  const [contenedoresVisibles, setContenedoresVisibles] = useState<Contenedor[]>([]);

  const [cargandoVisibles, setCargandoVisibles] = useState(false);

  const [dominios, setDominios] = useState<Dominio[]>([]);

  const [contenedores, setContenedores] = useState<Contenedor[]>([]);

  const [dbConfigs, setDbConfigs] = useState<TenantDbConfig[]>([]);


  // Selección de tenant
  const [tenantId, setTenantId] = useState('');


  // Flags de carga
  const [cargandoInicial, setCargandoInicial] = useState(false);

  const [cargandoContenedores, setCargandoContenedores] = useState(false);

  const [guardandoContenedor, setGuardandoContenedor] = useState(false);

  const [guardandoDb, setGuardandoDb] = useState(false);

  const [descubriendo, setDescubriendo] = useState(false);

  const [migrando, setMigrando] = useState<string | null>(null); // configId en migración


  // Dialog parametrizar conexión (flujo rápido: tenant → contenedor → form BD)
  const [dialogParametrizar, setDialogParametrizar] = useState(false);

  const [pTodasConfigs, setPTodasConfigs] = useState<TenantDbConfig[]>([]);

  const [pTenantId, setPTenantId] = useState('');

  const [pContenedores, setPContenedores] = useState<Contenedor[]>([]);

  const [pContenedor, setPContenedor] = useState<Contenedor | null>(null);

  const [pConfigDb, setPConfigDb] = useState<TenantDbConfig | null>(null);

  const [pFormDb, setPFormDb] = useState<DbForm>(DB_EMPTY);

  const [pMostrarUri, setPMostrarUri] = useState(false);

  const [pBases, setPBases] = useState<string[]>([]);

  const [pCargando, setPCargando] = useState(false);

  const [pDescubriendo, setPDescubriendo] = useState(false);

  const [pGuardando, setPGuardando] = useState(false);


  // Creación inline de contenedor (dentro del modal parametrizar)
  const [pNombreNuevo, setPNombreNuevo] = useState('');

  const [pSlugNuevo, setPSlugNuevo] = useState('');

  const [pSlugManualNuevo, setPSlugManualNuevo] = useState(false);

  const [pDominioNuevo, setPDominioNuevo] = useState('');

  const [pCreandoNuevo, setPCreandoNuevo] = useState(false);


  // Dialog contenedor
  const [dialogContenedor, setDialogContenedor] = useState(false);

  const [editandoContenedor, setEditandoContenedor] = useState<Contenedor | null>(null);

  const [formContenedor, setFormContenedor] = useState<ContenedorForm>(CONTENEDOR_EMPTY);

  const [slugManual, setSlugManual] = useState(false);


  // Dialog conexión BD
  const [dialogDb, setDialogDb] = useState(false);

  const [contenedorDb, setContenedorDb] = useState<Contenedor | null>(null);

  const [configDb, setConfigDb] = useState<TenantDbConfig | null>(null);

  const [formDb, setFormDb] = useState<DbForm>(DB_EMPTY);

  const [mostrarUri, setMostrarUri] = useState(false);

  const [basesDescubiertas, setBasesDescubiertas] = useState<string[]>([]);


  // ── Contenedores agrupados por perfil corporativo, para la tabla "Perfiles corporativos" ──
  const contenedoresPorCorporativo = useMemo(() => {
    const map = new Map<string, Contenedor[]>();
    for (const c of contenedoresVisibles) {
      const cid = c.corporativo?.iud || c.corporativo?._id || '';
      if (!cid) continue;
      const lista = map.get(cid) ?? [];
      lista.push(c);
      map.set(cid, lista);
    }
    return map;
  }, [contenedoresVisibles]);


  const perfilesConContenedores = useMemo(() => {
    const vistos = new Set<string>();
    return todosCorporativos
      .filter((t) => {
        const cid = t.corporativo?.iud;
        if (!cid || vistos.has(cid)) return false;
        vistos.add(cid);
        return true;
      })
      .map((t) => {
        const cid = t.corporativo!.iud;
        return {
          corporativoId: cid,
          razonSocial: t.corporativo?.razon_social || t.corporativo?.titulo || 'Sin nombre',
          nit: t.corporativo?.nit_ruc_rtn || '',
          tenantGlobalId: t.iud || '',
          contenedoresDelPerfil: contenedoresPorCorporativo.get(cid) ?? [],
        };
      })
      .sort((a, b) =>
        b.contenedoresDelPerfil.length - a.contenedoresDelPerfil.length
        || a.razonSocial.localeCompare(b.razonSocial)
      );
  }, [todosCorporativos, contenedoresPorCorporativo]);


  // ── Cargar contenedores + configs de BD para el tenant seleccionado ──
  const cargarTenant = useCallback((id: string) => {
    if (!id) return;
    setCargandoContenedores(true);
    setContenedores([]);
    setDbConfigs([]);
    Promise.all([
      contenedorService.listarPorTenant(id),
      dbConfigService.listarActivos(),
    ])
      .then(([c, d]) => {
        if (c.ok) setContenedores(c.data ?? []);
        if (d.ok) {
          // Filtrar solo las configs que pertenecen a este tenant
          const filtradas = (d.data ?? []).filter(
            (cfg) => resolveId(cfg.tenantGlobal) === id
          );
          setDbConfigs(filtradas);
        }
      })
      .catch(() => toast.error('Error al cargar datos del tenant'))
      .finally(() => setCargandoContenedores(false));
  }, []);


  // ── Datos maestros: tenants + dominios + contenedores visibles (para la tabla por perfil) ──
  const consultarDatosIniciales = useCallback(async () => {
    const [t, d, v] = await Promise.all([
      contenedorService.listarTenantsDisponibles(),
      listarDominios(),
      contenedorService.listarVisibles(),
    ]);
    if (t.ok) {
      const data = t.data ?? [];
      setTodosCorporativos(data);
      // Esta pantalla opera por tenantGlobal (contenedores/config BD se listan por
      // tenantGlobalId): una empresa que aún no tiene tenantGlobal vinculado llega con
      // iud:'' desde el backend (ese endpoint es compartido con otra pantalla que sí la
      // admite, usando corporativo.iud). Para el selector de arriba no sirve — y si hay
      // más de una, duplica la key '' en el <SelectItem>. La filtramos.
      setTenants(data.filter((tenant) => tenant.iud));
    }
    if (d.success) setDominios(d.data ?? []);
    if (v.ok) setContenedoresVisibles(v.data ?? []);
  }, []);


  // Marca la carga inicial durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([consultarDatosIniciales], () => { setCargandoInicial(true); setCargandoVisibles(true); }, { incluirMontaje: true });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    consultarDatosIniciales()
      .catch(() => toast.error('Error cargando datos iniciales'))
      .finally(() => {
        setCargandoInicial(false);
        setCargandoVisibles(false);
      });
  }, [consultarDatosIniciales]);


  // Tenant elegido en este momento, para descartar respuestas en vivo de una selección anterior.
  const tenantIdRef = useRef(tenantId);
  useEffect(() => { tenantIdRef.current = tenantId; }, [tenantId]);

  /**
   * Repite las consultas visibles sin indicadores de carga ni avisos. Solo actualiza listas: los formularios
   * y lo elegido dentro de los diálogos no se tocan.
   */
  const recargarEnSilencio = (): void => {
    const conservar = () => { /* se conserva lo que ya está en pantalla */ };
    consultarDatosIniciales().catch(conservar);
    const id = tenantIdRef.current;
    if (id) {
      Promise.all([contenedorService.listarPorTenant(id), dbConfigService.listarActivos()])
        .then(([c, d]) => {
          if (id !== tenantIdRef.current) return;
          if (c.ok) setContenedores(c.data ?? []);
          if (d.ok) setDbConfigs((d.data ?? []).filter((cfg) => resolveId(cfg.tenantGlobal) === id));
        })
        .catch(conservar);
    }
    if (!dialogParametrizar) return;
    dbConfigService.listarActivos()
      .then((res) => { if (res.ok) setPTodasConfigs(res.data ?? []); })
      .catch(conservar);
    if (pTenantId) {
      contenedorService.listarPorTenant(pTenantId)
        .then((res) => { if (res.ok) setPContenedores(res.data ?? []); })
        .catch(conservar);
    }
  };

  useCorporativoRealtime(() => recargarEnSilencio(), ['contenedores']);
  useDominiosRealtime(() => recargarEnSilencio(), ['dominios']);
  useEventoRealtime('tenantDb', recargarEnSilencio);


  const handleTenantChange = (val: string) => {
    setTenantId(val);
    cargarTenant(val);
  };


  // ── Mapa contenedor → config BD ──
  const configPorContenedor = useMemo(() => {
    const map = new Map<string, TenantDbConfig>();
    for (const cfg of dbConfigs) {
      const cid = resolveId(cfg.contenedorId);
      if (cid) map.set(cid, cfg);
    }
    return map;
  }, [dbConfigs]);


  // ── Form contenedor ──
  const handleContenedorField = (campo: keyof ContenedorForm, val: string) => {
    setFormContenedor((prev) => {
      const next = { ...prev, [campo]: val };
      if (campo === 'nombre' && !slugManual) next.slug = toSlug(val);
      return next;
    });
  };


  const abrirCrearContenedor = () => {
    setEditandoContenedor(null);
    setFormContenedor(CONTENEDOR_EMPTY);
    setSlugManual(false);
    setDialogContenedor(true);
  };


  const abrirEditarContenedor = (c: Contenedor) => {
    setEditandoContenedor(c);
    setFormContenedor({
      nombre: c.nombre,
      slug: c.slug ?? '',
      parentContenedorId: c.parentContenedorId ?? '',
      apisDominiosId: resolveId(c.apisDominios),
      dominioFrontend: c.dominioFrontend ?? '',
      descripcion: c.descripcion ?? '',
    });
    setSlugManual(true);
    setDialogContenedor(true);
  };


  const guardarContenedor = async () => {
    if (!formContenedor.nombre.trim()) { toast.warning('El nombre es obligatorio'); return; }
    if (!formContenedor.apisDominiosId) { toast.warning('Selecciona un dominio'); return; }

    setGuardandoContenedor(true);
    try {
      if (editandoContenedor) {
        const res = await contenedorService.actualizar(editandoContenedor.iud, {
          nombre: formContenedor.nombre.trim(),
          slug: formContenedor.slug.trim() || null,
          apisDominios: formContenedor.apisDominiosId,
          dominioFrontend: formContenedor.dominioFrontend.trim() || null,
          descripcion: formContenedor.descripcion.trim(),
        });
        if (res.ok) { toast.success('Contenedor actualizado'); setDialogContenedor(false); cargarTenant(tenantId); }
      } else {
        const payload: CrearContenedorPayload = {
          nombre: formContenedor.nombre.trim(),
          slug: formContenedor.slug.trim() || null,
          parentContenedorId: formContenedor.parentContenedorId || null,
          apisDominios: formContenedor.apisDominiosId,
          dominioFrontend: formContenedor.dominioFrontend.trim() || null,
          descripcion: formContenedor.descripcion.trim(),
        };
        const res = await contenedorService.crear(tenantId, payload);
        if (res.ok) { toast.success('Contenedor creado'); setDialogContenedor(false); cargarTenant(tenantId); }
      }
    } catch { toast.error('Error al guardar contenedor'); }
    finally { setGuardandoContenedor(false); }
  };


  const handleToggleEstado = async (c: Contenedor) => {
    const r = await Swal({
      title: `¿${c.estado ? 'Desactivar' : 'Activar'}?`,
      text: `"${c.nombre}"`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí',
      cancelButtonText: 'Cancelar',
    });
    if (!r.isConfirmed) return;
    try {
      if (c.estado) await contenedorService.desactivar(c.iud);
      else await contenedorService.activar(c.iud);
      toast.success(c.estado ? 'Desactivado' : 'Activado');
      cargarTenant(tenantId);
    } catch { toast.error('Error al cambiar estado'); }
  };


  // ── Dialog conexión BD ──
  const abrirConfigDb = async (c: Contenedor) => {
    setContenedorDb(c);
    setFormDb(DB_EMPTY);
    setConfigDb(null);
    setBasesDescubiertas([]);
    setMostrarUri(false);

    const existente = configPorContenedor.get(c.iud);
    if (existente) {
      // Cargar versión editable (incluye mongoUri)
      try {
        const res = await dbConfigService.obtenerEditable(existente.iud);
        if (res.ok) {
          const cfg = res.data;
          setConfigDb(cfg);
          setFormDb({
            poolName: cfg.poolName ?? '',
            mongoUri: cfg.mongoUri ?? '',
            dbName: cfg.dbName ?? '',
            urlBase: cfg.urlBase ?? '',
            parentTenantDbConfigId: resolveId(cfg.parentTenantDbConfig as string) ?? '',
            backupReplicaDbName: cfg.backupReplicaDbName ?? '',
          });
        }
      } catch { toast.error('Error al cargar configuración de BD'); }
    } else {
      // Prellenar poolName sugerido
      setFormDb((prev) => ({
        ...prev,
        poolName: `${c.slug || c.nombre.toLowerCase().replace(/\s+/g, '-')}-pool`,
      }));
    }

    setDialogDb(true);
  };


  const descubrirBases = async () => {
    if (!formDb.mongoUri.trim()) { toast.warning('Ingresa el mongoUri primero'); return; }
    setDescubriendo(true);
    setBasesDescubiertas([]);
    try {
      const res = await dbConfigService.descubrirBases(formDb.mongoUri.trim(), tenantId);
      if (res.ok && Array.isArray(res.bases)) {
        setBasesDescubiertas(res.bases);
        toast.success(`${res.bases.length} base(s) encontradas`);
      }
    } catch { toast.error('No se pudo conectar al cluster'); }
    finally { setDescubriendo(false); }
  };


  const guardarConexionDb = async () => {
    if (!formDb.poolName.trim()) { toast.warning('poolName es obligatorio'); return; }
    if (!formDb.mongoUri.trim()) { toast.warning('mongoUri es obligatorio'); return; }
    if (!formDb.dbName.trim()) { toast.warning('dbName es obligatorio'); return; }
    if (!contenedorDb) return;

    setGuardandoDb(true);
    try {
      const payload: GuardarConexionPayload = {
        tenantGlobalId: tenantId,
        contenedorId: contenedorDb.iud,
        poolName: formDb.poolName.trim(),
        mongoUri: formDb.mongoUri.trim(),
        dbName: formDb.dbName.trim(),
        urlBase: formDb.urlBase.trim() || null,
        parentTenantDbConfigId: formDb.parentTenantDbConfigId || null,
        backupReplicaDbName: formDb.backupReplicaDbName.trim() || null,
        configId: configDb?.iud || null,
      };
      const res = await dbConfigService.guardarConexion(payload);
      if (res.ok) {
        toast.success(configDb ? 'Conexión actualizada' : 'Conexión guardada');
        setDialogDb(false);
        cargarTenant(tenantId);
      }
    } catch (e: unknown) {
      const msg = (e as { message?: string })?.message || 'Error al guardar conexión';
      toast.error(msg);
    } finally { setGuardandoDb(false); }
  };


  const handleMigrar = async (cfg: TenantDbConfig) => {
    const r = await Swal({
      title: '¿Migrar schemas?',
      text: 'Esto registra todos los schemas de Mongoose en la BD del tenant.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Migrar',
      cancelButtonText: 'Cancelar',
    });
    if (!r.isConfirmed) return;

    setMigrando(cfg.iud);
    try {
      const res = await dbConfigService.migrarSchemas(cfg.iud);
      if (res.ok) {
        toast.success('Migración completada');
        cargarTenant(tenantId);
      }
    } catch { toast.error('Error en migración'); }
    finally { setMigrando(null); }
  };


  // ── Modal parametrizar conexión ──
  const abrirParametrizar = async () => {
    setPTenantId('');
    setPContenedores([]);
    setPContenedor(null);
    setPConfigDb(null);
    setPFormDb(DB_EMPTY);
    setPBases([]);
    setPMostrarUri(false);
    setPCargando(true);
    setDialogParametrizar(true);
    try {
      const res = await dbConfigService.listarActivos();
      if (res.ok) setPTodasConfigs(res.data ?? []);
    } catch { toast.error('Error cargando configuraciones BD'); }
    finally { setPCargando(false); }
  };


  const handlePTenantChange = async (id: string) => {
    setPTenantId(id);
    setPContenedor(null);
    setPConfigDb(null);
    setPFormDb(DB_EMPTY);
    setPBases([]);
    setPCargando(true);
    try {
      const res = await contenedorService.listarPorTenant(id);
      if (res.ok) setPContenedores(res.data ?? []);
    } catch { toast.error('Error cargando contenedores'); }
    finally { setPCargando(false); }
  };


  // Mapa contenedorId → config (sobre el set global cargado en el modal)
  const pConfigPorContenedor = useMemo(() => {
    const map = new Map<string, TenantDbConfig>();
    for (const cfg of pTodasConfigs) {
      const cid = resolveId(cfg.contenedorId);
      if (cid) map.set(cid, cfg);
    }
    return map;
  }, [pTodasConfigs]);

  const handlePContenedorChange = async (id: string) => {
    const cont = pContenedores.find((c) => c.iud === id);
    if (!cont) return;
    setPContenedor(cont);
    setPConfigDb(null);
    setPFormDb(DB_EMPTY);
    setPBases([]);

    const existente = pConfigPorContenedor.get(id);
    if (existente) {
      try {
        const res = await dbConfigService.obtenerEditable(existente.iud);
        if (res.ok) {
          const cfg = res.data;
          setPConfigDb(cfg);
          setPFormDb({
            poolName: cfg.poolName ?? '',
            mongoUri: cfg.mongoUri ?? '',
            dbName: cfg.dbName ?? '',
            urlBase: cfg.urlBase ?? '',
            parentTenantDbConfigId: resolveId(cfg.parentTenantDbConfig as string) ?? '',
            backupReplicaDbName: cfg.backupReplicaDbName ?? '',
          });
        }
      } catch { toast.error('Error cargando configuración existente'); }
    } else {
      setPFormDb((prev) => ({
        ...prev,
        poolName: `${cont.slug || cont.nombre.toLowerCase().replace(/\s+/g, '-')}-pool`,
      }));
    }
  };


  const pDescubrirBases = async () => {
    if (!pFormDb.mongoUri.trim()) { toast.warning('Ingresa el mongoUri primero'); return; }
    setPDescubriendo(true);
    setPBases([]);
    try {
      const res = await dbConfigService.descubrirBases(pFormDb.mongoUri.trim(), pTenantId);
      if (res.ok && Array.isArray(res.bases)) {
        setPBases(res.bases);
        toast.success(`${res.bases.length} base(s) encontradas`);
      }
    } catch { toast.error('No se pudo conectar al cluster'); }
    finally { setPDescubriendo(false); }
  };


  const pGuardarConexion = async () => {
    if (!pFormDb.poolName.trim()) { toast.warning('poolName es obligatorio'); return; }
    if (!pFormDb.mongoUri.trim()) { toast.warning('mongoUri es obligatorio'); return; }
    if (!pFormDb.dbName.trim()) { toast.warning('dbName es obligatorio'); return; }
    if (!pContenedor || !pTenantId) return;

    setPGuardando(true);
    try {
      const payload: GuardarConexionPayload = {
        tenantGlobalId: pTenantId,
        contenedorId: pContenedor.iud,
        poolName: pFormDb.poolName.trim(),
        mongoUri: pFormDb.mongoUri.trim(),
        dbName: pFormDb.dbName.trim(),
        urlBase: pFormDb.urlBase.trim() || null,
        parentTenantDbConfigId: pFormDb.parentTenantDbConfigId || null,
        backupReplicaDbName: pFormDb.backupReplicaDbName.trim() || null,
        configId: pConfigDb?.iud || null,
      };
      const res = await dbConfigService.guardarConexion(payload);
      if (res.ok) {
        toast.success(pConfigDb ? 'Conexión actualizada' : 'Conexión guardada');
        setDialogParametrizar(false);
        if (tenantId === pTenantId) cargarTenant(tenantId);
      }
    } catch (e: unknown) {
      toast.error((e as { message?: string })?.message || 'Error al guardar conexión');
    } finally { setPGuardando(false); }
  };


  const pCrearContenedor = async () => {
    if (!pNombreNuevo.trim()) { toast.warning('El nombre del contenedor es obligatorio'); return; }
    if (!pDominioNuevo) { toast.warning('Selecciona un dominio API'); return; }
    setPCreandoNuevo(true);
    try {
      const res = await contenedorService.crear(pTenantId, {
        nombre: pNombreNuevo.trim(),
        slug: pSlugNuevo.trim() || null,
        apisDominios: pDominioNuevo,
      });
      if (res.ok) {
        toast.success('Contenedor creado');
        // Recargar lista y auto-seleccionar el nuevo
        const resConts = await contenedorService.listarPorTenant(pTenantId);
        if (resConts.ok) {
          setPContenedores(resConts.data ?? []);
          await handlePContenedorChange(res.data.iud);
        }
        // Limpiar mini-form
        setPNombreNuevo('');
        setPSlugNuevo('');
        setPSlugManualNuevo(false);
        setPDominioNuevo('');
        // Refrescar tabla principal si coincide el tenant
        if (tenantId === pTenantId) cargarTenant(tenantId);
      }
    } catch { toast.error('Error al crear contenedor'); }
    finally { setPCreandoNuevo(false); }
  };


  // ── Derivados ──
  const tenantLabel = useMemo(() => {
    const t = tenants.find((t) => t.iud === tenantId);
    return t?.corporativo?.razon_social || t?.corporativo?.titulo || t?.iud || '';
  }, [tenants, tenantId]);


  const opcionesParent = useMemo(
    () => contenedores.filter((c) => c.estado && c.iud !== editandoContenedor?.iud),
    [contenedores, editandoContenedor]
  );


  const otrasConfigs = useMemo(
    () => dbConfigs.filter((c) => c.iud !== configDb?.iud),
    [dbConfigs, configDb]
  );


  // Set de tenantIds que ya tienen al menos una DB config (parametrizados)
  const pTenantsParametrizados = useMemo(() => {
    const s = new Set<string>();
    for (const c of pTodasConfigs) {
      const tid = resolveId(c.tenantGlobal as string);
      if (tid) s.add(tid);
    }
    return s;
  }, [pTodasConfigs]);


  return {
    perfilesConContenedores,
    cargarTenant,
    handleTenantChange,
    configPorContenedor,
    handleContenedorField,
    abrirCrearContenedor,
    abrirEditarContenedor,
    guardarContenedor,
    handleToggleEstado,
    abrirConfigDb,
    descubrirBases,
    guardarConexionDb,
    handleMigrar,
    abrirParametrizar,
    handlePTenantChange,
    handlePContenedorChange,
    pDescubrirBases,
    pGuardarConexion,
    pCrearContenedor,
    tenantLabel,
    opcionesParent,
    otrasConfigs,
    pTenantsParametrizados,
    pConfigPorContenedor,
    tenants,
    setTenants,
    setTodosCorporativos,
    setContenedoresVisibles,
    cargandoVisibles,
    setCargandoVisibles,
    dominios,
    setDominios,
    contenedores,
    tenantId,
    cargandoInicial,
    setCargandoInicial,
    cargandoContenedores,
    guardandoContenedor,
    guardandoDb,
    descubriendo,
    migrando,
    dialogParametrizar,
    setDialogParametrizar,
    pTenantId,
    pContenedores,
    pContenedor,
    pConfigDb,
    pFormDb,
    setPFormDb,
    pMostrarUri,
    setPMostrarUri,
    pBases,
    pCargando,
    pDescubriendo,
    pGuardando,
    pNombreNuevo,
    setPNombreNuevo,
    pSlugNuevo,
    setPSlugNuevo,
    pSlugManualNuevo,
    setPSlugManualNuevo,
    pDominioNuevo,
    setPDominioNuevo,
    pCreandoNuevo,
    dialogContenedor,
    setDialogContenedor,
    editandoContenedor,
    formContenedor,
    setSlugManual,
    dialogDb,
    setDialogDb,
    contenedorDb,
    configDb,
    formDb,
    setFormDb,
    mostrarUri,
    setMostrarUri,
    basesDescubiertas,
  };
}

/** Forma del estado y acciones que devuelve `useContenedorParametrizacion` (la usan los componentes de sección). */
export type ContenedorParametrizacionEstado = ReturnType<typeof useContenedorParametrizacion>;
