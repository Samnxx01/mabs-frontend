import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';
import { type InventarioConfigTarjeta, type InventarioJerarquiaSaCounterIndice, type InventarioTenantGlobalOpcion, type InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import { type UsuarioOption } from '@/app/services/routesService';
import { normalizePathKey, resolveModuleCatalogToPathRow as resolveModuleRouteRow } from '../../inventario/inventarioFormularioPathMatch';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { InventarioFormulariosTenantSavePayload, FormRow, esIdApiValido, normalizarIdApi, rowMatchesNeedle, matchesUsuarioNombreCorreo, matchesTenantSuperAdminRow, matchesTenantGlobalRow, mergeTenantGlobalesListas, mergeUsuariosListas, mergeSaArbolListas, mergeJerarquiaSaListas, extraerSaIdsRamaDesdeOpciones, toCheckedMap, usuarioIdsDesdeFormulariosConfig, resolverRutaIdDesdeTarjetaConfig, tarjetaConfigMatchesNeedle, buildTarjetaConfigPayload, resolveFocusedRouteRow, resolveCatalogPathForFocus, usuarioPerteneceAlgunaSaMarcada, InventarioFormulariosTenantModalProps } from './inventarioFormulariosTenantModalTipos';

/**
 * Estado, efectos y acciones de InventarioFormulariosTenantModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioFormulariosTenantModal(props: InventarioFormulariosTenantModalProps) {
  const { modules = [], onFormulariosAutorizacionApplied, openParametrizacion: openParamControlled, onOpenParametrizacionChange, openAutorizacion: openAuthControlled, onOpenAutorizacionChange, open: openLegacy, onOpenChange: onOpenChangeLegacy, focusModulePath = null, focusTarjeta = null, alcanceTenantSuperAdminId = null } = props;

  const [openParamInternal, setOpenParamInternal] = useState(false);

  const [openAuthInternal, setOpenAuthInternal] = useState(false);

  const openParametrizacion = openParamControlled ?? openParamInternal;

  const openAutorizacion = openAuthControlled ?? openLegacy ?? openAuthInternal;

  const modalAbierto = openParametrizacion || openAutorizacion;


  const setOpenParametrizacion = useCallback(
    (next: boolean) => {
      onOpenParametrizacionChange?.(next);
      if (openParamControlled === undefined) setOpenParamInternal(next);
    },
    [onOpenParametrizacionChange, openParamControlled],
  );


  const setOpenAutorizacion = useCallback(
    (next: boolean) => {
      onOpenAutorizacionChange?.(next);
      onOpenChangeLegacy?.(next);
      if (openAuthControlled === undefined && openLegacy === undefined) setOpenAuthInternal(next);
    },
    [onOpenAutorizacionChange, onOpenChangeLegacy, openAuthControlled, openLegacy],
  );

  const [needleRutas, setNeedleRutas] = useState('');

  /** Filtro solo para la lista de TenantSuperAdmin (seleccion de rama). */
  const [needleSa, setNeedleSa] = useState('');

  /** Filtro solo para tenant global ya cargados en la rama marcada. */
  const [needleTenantGlobal, setNeedleTenantGlobal] = useState('');

  const [needleUsuario, setNeedleUsuario] = useState('');

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [rows, setRows] = useState<FormRow[]>([]);

  const [selectedRutas, setSelectedRutas] = useState<Record<string, boolean>>({});

  const [tenantGlobales, setTenantGlobales] = useState<InventarioTenantGlobalOpcion[]>([]);

  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<InventarioTenantSuperAdminOpcion[]>([]);

  const [saArbolRama, setSaArbolRama] = useState<InventarioTenantSuperAdminOpcion[]>([]);

  const [jerarquiaSaCounters, setJerarquiaSaCounters] = useState<InventarioJerarquiaSaCounterIndice[]>([]);

  const [usuarios, setUsuarios] = useState<UsuarioOption[]>([]);

  const [selectedUsuarios, setSelectedUsuarios] = useState<Record<string, boolean>>({});

  const [seleccionSaId, setSeleccionSaId] = useState('');

  /** DIOS: puede marcar varios SA; al guardar se aplica la misma autorizacion a cada uno. */
  const [selectedSaIds, setSelectedSaIds] = useState<Record<string, boolean>>({});

  /** Tenant global de la rama marcados para delimitar alcance de usuarios. */
  const [selectedTenantGlobales, setSelectedTenantGlobales] = useState<Record<string, boolean>>({});

  const [tarjetasConfig, setTarjetasConfig] = useState<InventarioConfigTarjeta[]>([]);

  /** Tarjeta elegida en inventarioconfigtarjetas para alcance + ruta en autorizacion. */
  const [selectedTarjetaConfigId, setSelectedTarjetaConfigId] = useState<string | null>(null);

  const [needleTarjetasConfig, setNeedleTarjetasConfig] = useState('');

  const [esDios, setEsDios] = useState(false);

  const [meta, setMeta] = useState<{
    alcance?: string;
    origenResolucion?: string;
    totalRutasActivas?: number;
    totalFormulariosSubformularios?: number;
    totalMostrados?: number;
    ayuda?: string | null;
    inventarioFormulariosModoAlcance?: string;
    requiereParametrizacionTenantSuperAdmin?: boolean;
    tenantSuperAdminAnclaId?: string | null;
    tenantGlobalJerarquiaOk?: boolean;
    totalTenantGlobalEnRama?: number;
    filtroCorporativoCountersActivo?: boolean;
    formulariosFiltradosPorHerencia?: boolean;
    herenciaVistasVacias?: boolean;
    totalVistasHerenciaRama?: number;
    ejecutorBypassHerencia?: boolean;
    totalSaEnArbolRama?: number;
    totalSaArbolRama?: number;
    totalUsuariosRama?: number;
    jwtTenantSuperAdminCanonicoId?: string | null;
    tenantSuperAdminRolParametrizado?: { id: string; nombre: string } | null;
    rolSesionId?: string | null;
    rolSesionNombre?: string | null;
    resolucionSaOk?: boolean;
    rolParametrizadoCoincideSesion?: boolean;
    jwtSaDesincronizado?: boolean;
    diagnosticoRamaUsuarios?: {
      saIdsEnRama?: string[];
      totalTgEnRama?: number;
      totalCorpEnRama?: number;
      totalRolesEnRama?: number;
      propietariosSa?: Array<{ usuarioId: string; saId: string }>;
      documentosRegisCandidatos?: number;
      rechazadosPorFiltro?: number;
      saAnclaResuelto?: string | null;
    } | null;
  } | null>(null);

  /** Ultima ruta marcada en el listado; el panel derecho describe esta fila. */
  const [rutaContextoId, setRutaContextoId] = useState<string | null>(null);

  /** Modulo del catalogo (path unico) sobre el que se declara la parametrizacion; obligatorio si hay `modules`. */
  const [moduloParametrizarPath, setModuloParametrizarPath] = useState<string | null>(null);


  const moduleRouteMatches = useMemo(() => {
    return modules.map((module) => {
      const { row, kind } = resolveModuleRouteRow(module.path, rows, { tab: module.tab });
      return {
        ...module,
        route: row,
        matchKind: kind,
      };
    });
  }, [modules, rows]);


  const rutaContextoRow = useMemo(
    () => (rutaContextoId ? rows.find((r) => r.id === rutaContextoId) ?? null : null),
    [rutaContextoId, rows],
  );


  const tituloCatalogoParaContexto = useMemo(() => {
    if (moduloParametrizarPath) {
      const m = modules.find((x) => x.path === moduloParametrizarPath);
      if (m) return m.title;
    }
    if (!rutaContextoRow) return null;
    const exact = modules.find(
      (m) => normalizePathKey(m.path) === normalizePathKey(rutaContextoRow.path),
    );
    if (exact) return exact.title;
    for (const m of modules) {
      const { row } = resolveModuleRouteRow(m.path, rows);
      if (row?.id === rutaContextoRow.id) return m.title;
    }
    return null;
  }, [rutaContextoRow, modules, rows, moduloParametrizarPath]);


  const moduloParametrizarInfo = useMemo(
    () => (moduloParametrizarPath ? modules.find((m) => m.path === moduloParametrizarPath) ?? null : null),
    [moduloParametrizarPath, modules],
  );


  const moduloParametrizarMatch = useMemo(
    () =>
      moduloParametrizarPath
        ? moduleRouteMatches.find((m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath)) ?? null
        : null,
    [moduleRouteMatches, moduloParametrizarPath],
  );


  const moduloParametrizarTieneRuta = !modules.length || Boolean(moduloParametrizarMatch?.route);


  const tarjetaSeleccionadaAutorizacion = useMemo(() => {
    if (!selectedTarjetaConfigId) return null;
    return tarjetasConfig.find((t) => t.id === selectedTarjetaConfigId) ?? null;
  }, [selectedTarjetaConfigId, tarjetasConfig]);


  const tarjetaModuloActiva = useMemo(() => {
    if (tarjetaSeleccionadaAutorizacion) return tarjetaSeleccionadaAutorizacion;
    if (focusTarjeta?.tarjetaId) {
      const byId = tarjetasConfig.find((t) => t.id === focusTarjeta.tarjetaId);
      if (byId) return byId;
    }
    if (!moduloParametrizarPath) return null;
    const key = normalizePathKey(moduloParametrizarPath);
    return (
      tarjetasConfig.find((t) => normalizePathKey(t.moduloPath || '') === key)
      ?? tarjetasConfig.find((t) => normalizePathKey(t.path || '') === key)
      ?? tarjetasConfig.find(
        (t) => moduloParametrizarInfo?.tab && t.tab === moduloParametrizarInfo.tab,
      )
      ?? null
    );
  }, [tarjetasConfig, moduloParametrizarPath, moduloParametrizarInfo, focusTarjeta?.tarjetaId, tarjetaSeleccionadaAutorizacion]);


  const refreshTarjetasConfig = useCallback(async (saQuery?: string) => {
    const saParam = saQuery && esIdApiValido(saQuery) ? normalizePublicIdForApi(saQuery) : undefined;
    try {
      const data = await inventarioService.listarTarjetasConfig(saParam);
      setTarjetasConfig(data);
    } catch {
      setTarjetasConfig([]);
    }
  }, []);


  /** Agrega tenant global + usuarios de uno o varios SA sin resetear checkboxes marcados. */
  const refreshRamasSeleccionadas = useCallback(async (saIds: string[]) => {
    const valid = [
      ...new Set(
        saIds.map((id) => normalizePublicIdForApi(id)).filter((id) => esIdApiValido(id)),
      ),
    ];
    if (!valid.length) {
      setTenantGlobales([]);
      setUsuarios([]);
      setSaArbolRama([]);
      setJerarquiaSaCounters([]);
      setMeta((prev) =>
        prev
          ? {
              ...prev,
              tenantGlobalJerarquiaOk: false,
              totalTenantGlobalEnRama: 0,
            }
          : null,
      );
      return;
    }

    setLoading(true);
    try {
      const responses = await Promise.all(
        valid.map((id) => inventarioService.obtenerFormulariosAutorizacionOpciones(id)),
      );
      const mergedTg = mergeTenantGlobalesListas(responses.map((r) => r.tenantGlobales || []));
      const mergedUsuarios = mergeUsuariosListas(responses.map((r) => r.usuarios || []));
      const mergedSaArbol = mergeSaArbolListas(responses.map((r) => r.saArbolRama || []));
      const mergedJerarquia = mergeJerarquiaSaListas(responses.map((r) => r.jerarquiaSaCounters || []));
      setTenantGlobales(mergedTg);
      setUsuarios(mergedUsuarios);
      setSaArbolRama(mergedSaArbol);
      setJerarquiaSaCounters(mergedJerarquia);
      setSelectedTenantGlobales((prev) => {
        const next: Record<string, boolean> = {};
        mergedTg.forEach((tg) => {
          const id = normalizarIdApi(tg.iud);
          if (!id) return;
          next[id] = prev[id] ?? true;
        });
        return next;
      });
      setSelectedUsuarios((prev) => {
        const mergedIds = new Set(mergedUsuarios.map((u) => u.iud));
        const next: Record<string, boolean> = {};
        Object.entries(prev).forEach(([id, checked]) => {
          if (checked && mergedIds.has(id)) next[id] = true;
        });
        const yaMarcados = Object.values(next).some(Boolean);
        if (!yaMarcados && mergedUsuarios.length === 1) {
          next[mergedUsuarios[0].iud] = true;
        }
        return next;
      });
      setSeleccionSaId(valid[valid.length - 1]);
      const lastMeta = responses[responses.length - 1]?.meta;
      setMeta((prev) => ({
        ...(prev || {}),
        ...(lastMeta || {}),
        tenantGlobalJerarquiaOk: mergedTg.length > 0,
        totalTenantGlobalEnRama: mergedTg.length,
        totalSaArbolRama: mergedSaArbol.length,
        totalSaEnArbolRama: mergedJerarquia.length,
        totalUsuariosRama: mergedUsuarios.length,
        inventarioFormulariosModoAlcance:
          valid.length > 1 ? 'dios_multi_sa' : lastMeta?.inventarioFormulariosModoAlcance ?? prev?.inventarioFormulariosModoAlcance,
      }));
      if (mergedUsuarios.length === 0) {
        const diag = lastMeta?.diagnosticoRamaUsuarios;
        const canon = lastMeta?.jwtTenantSuperAdminCanonicoId || '—';
        const rolP = lastMeta?.tenantSuperAdminRolParametrizado;
        toast.info(
          `Sin usuarios en rama. SA canónico: ${canon.slice(-8)} · rol parametrizado: ${rolP?.nombre || '—'} · candidatos Regis: ${diag?.documentosRegisCandidatos ?? 0} · rechazados: ${diag?.rechazadosPorFiltro ?? 0}`,
        );
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al cargar ramas';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);


  const aplicarAlcanceDesdeTarjetaConfig = useCallback(
    async (tarjeta: InventarioConfigTarjeta) => {
      setSelectedTarjetaConfigId(tarjeta.id);

      const saId = normalizarIdApi(tarjeta.tenantSuperAdminId);
      if (saId) {
        const preview = await inventarioService.obtenerFormulariosAutorizacionOpciones(saId);
        const branchSaIds = extraerSaIdsRamaDesdeOpciones(
          preview.saArbolRama || [],
          preview.jerarquiaSaCounters || [],
          saId,
        );
        const saTargets = branchSaIds.length ? branchSaIds : [saId];
        setSelectedSaIds(Object.fromEntries(saTargets.map((id) => [id, true])));
        setSeleccionSaId(saId);
        await refreshRamasSeleccionadas(saTargets);
        await refreshTarjetasConfig(saId);
      }

      const rutaId = resolverRutaIdDesdeTarjetaConfig(tarjeta, rows);
      if (rutaId) {
        setSelectedRutas({ [rutaId]: true });
        setRutaContextoId(rutaId);
        const row = rows.find((r) => normalizarIdApi(r.id) === rutaId);
        if (row) {
          const usuarioIds = usuarioIdsDesdeFormulariosConfig([row]);
          if (usuarioIds.length) {
            setSelectedUsuarios((prev) => {
              const next = { ...prev };
              usuarioIds.forEach((uid) => {
                next[uid] = true;
              });
              return next;
            });
          }
        }
      }

      if (tarjeta.moduloPath) {
        const mod = modules.find(
          (m) => normalizePathKey(m.path) === normalizePathKey(tarjeta.moduloPath || ''),
        );
        if (mod) setModuloParametrizarPath(mod.path);
      } else if (tarjeta.path) {
        const mod = modules.find((m) => normalizePathKey(m.path) === normalizePathKey(tarjeta.path));
        if (mod) setModuloParametrizarPath(mod.path);
      }
    },
    [rows, modules, refreshRamasSeleccionadas, refreshTarjetasConfig],
  );


  /** Carga catalogo de formularios y lista de SA (no pisa la seleccion multiple). */
  const loadCatalogo = useCallback(async () => {
    setLoading(true);
    try {
      const saTarjeta = normalizarIdApi(
        focusTarjeta?.tenantSuperAdminId ?? alcanceTenantSuperAdminId ?? null,
      );
      const soloCatalogo = openParametrizacion && !openAutorizacion;
      const [data, tarjetasIniciales] = await Promise.all([
        inventarioService.obtenerFormulariosAutorizacionOpciones(
          saTarjeta || undefined,
          soloCatalogo ? { soloCatalogo: true } : undefined,
        ),
        soloCatalogo
          ? Promise.resolve([])
          : inventarioService.listarTarjetasConfig(saTarjeta || undefined).catch(() => []),
      ]);
      setTarjetasConfig(tarjetasIniciales);
      const formRows: FormRow[] = (data.formularios || []).map((f) => ({
        id: f.id,
        name: f.name,
        path: f.path,
        tipoNodo: f.tipoNodo,
        formulariosConfig: f.formulariosConfig,
      }));
      const focusedRow = resolveFocusedRouteRow(formRows, focusTarjeta, focusModulePath);
      const selectedByModule: Record<string, boolean> = {};
      if (focusedRow) {
        selectedByModule[focusedRow.id] = true;
      } else if (focusModulePath || focusTarjeta) {
        /* tarjeta sin ruta resuelta: no marcar otras filas */
      } else {
        const modulePathSet = new Set(modules.map((module) => normalizePathKey(module.path)));
        formRows.forEach((row) => {
          if (modulePathSet.has(normalizePathKey(row.path))) selectedByModule[row.id] = true;
        });
      }
      const selectedRows = Object.keys(selectedByModule).length
        ? formRows.filter((row) => selectedByModule[row.id])
        : [];
      const usuariosParametrizados = usuarioIdsDesdeFormulariosConfig(selectedRows);
      setRows(formRows);
      setSelectedRutas(selectedByModule);
      setRutaContextoId(focusedRow?.id ?? selectedRows[0]?.id ?? null);
      setTenantSuperAdmins(data.tenantSuperAdmins || []);
      setSaArbolRama(data.saArbolRama || []);
      setJerarquiaSaCounters(data.jerarquiaSaCounters || []);
      setSelectedUsuarios(toCheckedMap(usuariosParametrizados));
      setEsDios(Boolean(data.policy?.esDios));
      setMeta(data.meta ?? null);

      const anclaMeta = data.meta?.tenantSuperAdminAnclaId ? String(data.meta.tenantSuperAdminAnclaId) : '';
      const ancla = saTarjeta || anclaMeta;
      const branchSaIds = extraerSaIdsRamaDesdeOpciones(
        data.saArbolRama || [],
        data.jerarquiaSaCounters || [],
        ancla,
      );
      if (branchSaIds.length > 0) {
        setSelectedSaIds(Object.fromEntries(branchSaIds.map((id) => [id, true])));
        setSeleccionSaId(ancla || branchSaIds[0]);
      } else if (ancla) {
        setSeleccionSaId(ancla);
        setSelectedSaIds({ [ancla]: true });
      } else {
        setSeleccionSaId('');
        setSelectedSaIds({});
      }

      const focusTarjetaId = normalizarIdApi(focusTarjeta?.tarjetaId);
      if (focusTarjetaId) {
        setSelectedTarjetaConfigId(focusTarjetaId);
      }

      setTenantGlobales(data.tenantGlobales || []);
      setUsuarios(data.usuarios || []);
      setSelectedTenantGlobales(
        toCheckedMap((data.tenantGlobales || []).map((t) => t.iud)),
      );
      if (usuariosParametrizados.length) {
        setSelectedUsuarios((prev) => {
          const next = { ...prev };
          usuariosParametrizados.forEach((id) => {
            next[id] = true;
          });
          return next;
        });
      }

      if (!data.policy?.esDios) {
        toast.info('Solo el rol DIOS puede persistir formulariosConfig en rutas. Podras revisar datos pero no guardar.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al cargar datos';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [
    focusModulePath,
    focusTarjeta,
    alcanceTenantSuperAdminId,
    modules,
    openParametrizacion,
    openAutorizacion,
  ]);


  useEffect(() => {
    if (!modalAbierto) return;
    setNeedleRutas('');
    setSeleccionSaId('');
    setSelectedSaIds({});
    setSaArbolRama([]);
    setJerarquiaSaCounters([]);
    setTarjetasConfig([]);
    setNeedleSa('');
    setNeedleTenantGlobal('');
    setNeedleUsuario('');
    setNeedleTarjetasConfig('');
    setSelectedTarjetaConfigId(null);
    setSelectedTenantGlobales({});
    const catalogMatch = resolveCatalogPathForFocus(focusTarjeta, focusModulePath, modules);
    setModuloParametrizarPath(catalogMatch);
    void loadCatalogo();
  }, [modalAbierto, loadCatalogo, focusModulePath, focusTarjeta, modules]);


  const usarSaMultiSelect = esDios && tenantSuperAdmins.length > 0;


  const saIdsMarcados = useMemo(
    () => Object.entries(selectedSaIds).filter(([, v]) => v).map(([k]) => k),
    [selectedSaIds],
  );


  const filteredTarjetasConfigAuth = useMemo(() => {
    const saSet = new Set(saIdsMarcados.map((id) => normalizarIdApi(id)).filter(Boolean));
    return tarjetasConfig.filter((tarjeta) => {
      if (saSet.size) {
        const saTarjeta = normalizarIdApi(tarjeta.tenantSuperAdminId);
        if (saTarjeta && !saSet.has(saTarjeta)) return false;
      }
      return tarjetaConfigMatchesNeedle(tarjeta, needleTarjetasConfig);
    });
  }, [tarjetasConfig, saIdsMarcados, needleTarjetasConfig]);


  useEffect(() => {
    if (!openAutorizacion) return;
    const saQuery = saIdsMarcados[0] || seleccionSaId || undefined;
    void refreshTarjetasConfig(saQuery);
  }, [openAutorizacion, saIdsMarcados, seleccionSaId, refreshTarjetasConfig]);


  useEffect(() => {
    if (!openAutorizacion || !tarjetasConfig.length) return;
    const focusId = normalizarIdApi(focusTarjeta?.tarjetaId);
    if (!focusId) return;
    const tarjeta = tarjetasConfig.find((t) => normalizarIdApi(t.id) === focusId);
    if (!tarjeta) return;
    if (selectedTarjetaConfigId === tarjeta.id) return;
    void aplicarAlcanceDesdeTarjetaConfig(tarjeta);
  }, [
    openAutorizacion,
    tarjetasConfig,
    focusTarjeta?.tarjetaId,
    selectedTarjetaConfigId,
    aplicarAlcanceDesdeTarjetaConfig,
  ]);


  const resolverSaIdsParaGuardar = (): string[] => {
    const normList = (ids: string[]) =>
      [...new Set(ids.map((id) => normalizarIdApi(id)).filter(Boolean))];

    if (usarSaMultiSelect) {
      const marcados = normList(saIdsMarcados);
      if (marcados.length) return marcados;
    }

    const anclaRaw =
      meta?.tenantSuperAdminAnclaId ||
      meta?.jwtTenantSuperAdminCanonicoId ||
      seleccionSaId ||
      saIdsMarcados[0] ||
      '';
    const ancla = normalizarIdApi(anclaRaw);
    if (ancla) return [ancla];

    return normList(saIdsMarcados);
  };


  useEffect(() => {
    setRutaContextoId((ctx) => {
      if (ctx && selectedRutas[ctx]) return ctx;
      const ids = Object.entries(selectedRutas)
        .filter(([, v]) => v)
        .map(([k]) => k);
      return ids[0] ?? null;
    });
  }, [selectedRutas]);


  const filteredRutas = useMemo(
    () => {
      const base =
        modules.length > 0 && moduloParametrizarMatch?.route
          ? rows.filter((r) => r.id === moduloParametrizarMatch.route?.id)
          : rows;
      return base.filter((r) => rowMatchesNeedle(r, needleRutas));
    },
    [modules.length, moduloParametrizarMatch?.route, moduloParametrizarTieneRuta, rows, needleRutas],
  );


  const filteredTenantGlobales = useMemo(
    () => tenantGlobales.filter((t) => matchesTenantGlobalRow(t, needleTenantGlobal)),
    [tenantGlobales, needleTenantGlobal],
  );


  const filteredTenantSuperAdmins = useMemo(
    () => tenantSuperAdmins.filter((t) => matchesTenantSuperAdminRow(t, needleSa)),
    [tenantSuperAdmins, needleSa],
  );


  const toggleSa = (id: string, checked: boolean): void => {
    setSelectedSaIds((prev) => {
      const next = { ...prev, [id]: checked };
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      if (checked) setSeleccionSaId(id);
      else if (seleccionSaId === id) setSeleccionSaId(marcados[marcados.length - 1] || '');
      void refreshRamasSeleccionadas(marcados);
      void refreshTarjetasConfig(marcados[marcados.length - 1] || undefined);
      return next;
    });
  };


  const selectAllSaVisible = (checked: boolean): void => {
    const visibles = filteredTenantSuperAdmins;
    if (checked) {
      const next: Record<string, boolean> = { ...selectedSaIds };
      visibles.forEach((t) => {
        next[t.iud] = true;
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      setSelectedSaIds(next);
      if (marcados.length) setSeleccionSaId(marcados[marcados.length - 1]);
      void refreshRamasSeleccionadas(marcados);
      return;
    }

    if (needleSa.trim()) {
      const next = { ...selectedSaIds };
      visibles.forEach((t) => {
        delete next[t.iud];
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      setSelectedSaIds(next);
      setSeleccionSaId(marcados[marcados.length - 1] || '');
      void refreshRamasSeleccionadas(marcados);
      return;
    }

    setSelectedSaIds({});
    setSeleccionSaId('');
    void refreshRamasSeleccionadas([]);
  };


  const usuariosEnAlcanceMarcado = useMemo(() => {
    const saSet = new Set(saIdsMarcados.map((id) => normalizarIdApi(id)).filter(Boolean));
    const tgMarcados = Object.entries(selectedTenantGlobales)
      .filter(([, v]) => v)
      .map(([k]) => normalizarIdApi(k))
      .filter(Boolean);
    const tgSet = new Set(tgMarcados);
    const hayTgEnRama = tenantGlobales.length > 0;

    return usuarios.filter((u) => {
      const uSa = normalizarIdApi(u.tenantSuperAdmin);
      const uTg = normalizarIdApi(u.tenantGlobal);
      if (saSet.size && uSa && !saSet.has(uSa)) return false;
      if (hayTgEnRama && tgSet.size > 0 && uTg && !tgSet.has(uTg)) return false;
      return true;
    });
  }, [usuarios, saIdsMarcados, selectedTenantGlobales, tenantGlobales.length]);


  const filteredUsuarios = useMemo(
    () => usuariosEnAlcanceMarcado.filter((u) => matchesUsuarioNombreCorreo(u, needleUsuario)),
    [usuariosEnAlcanceMarcado, needleUsuario],
  );


  const rutaIdsMarcados = useMemo(
    () => Object.entries(selectedRutas).filter(([, v]) => v).map(([k]) => k),
    [selectedRutas],
  );


  const resolverAlcanceDesdeFormulario = useCallback((): string[] => {
    const fromFocus = normalizarIdApi(focusTarjeta?.tenantSuperAdminId ?? null);
    const fromProp = normalizarIdApi(alcanceTenantSuperAdminId ?? null);
    const fromMeta = normalizarIdApi(
      meta?.tenantSuperAdminAnclaId || meta?.jwtTenantSuperAdminCanonicoId || '',
    );
    const id = fromFocus || fromProp || fromMeta;
    return id ? [id] : [];
  }, [
    focusTarjeta?.tenantSuperAdminId,
    alcanceTenantSuperAdminId,
    meta?.tenantSuperAdminAnclaId,
    meta?.jwtTenantSuperAdminCanonicoId,
  ]);


  const alcanceParametrizacionIds = useMemo(
    () => resolverAlcanceDesdeFormulario(),
    [resolverAlcanceDesdeFormulario],
  );


  const alcanceParametrizacionLabel = useMemo(() => {
    const id = alcanceParametrizacionIds[0];
    if (!id) return null;
    const sa = tenantSuperAdmins.find((t) => normalizarIdApi(t.iud) === id);
    return sa?.label || `TenantSuperAdmin …${id.slice(-8)}`;
  }, [alcanceParametrizacionIds, tenantSuperAdmins]);


  const mostrarSelectorSa =
    tenantSuperAdmins.length > 0 &&
    (Boolean(meta?.requiereParametrizacionTenantSuperAdmin) ||
      meta?.inventarioFormulariosModoAlcance === 'jwt_sa' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param_jwt' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param_propietario' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_multi_sa');


  const mostrarSelectorSaEnAutorizacion =
    mostrarSelectorSa && alcanceParametrizacionIds.length === 0;


  const toggleRuta = (id: string, checked: boolean): void => {
    setSelectedRutas((prev) => ({ ...prev, [id]: checked }));
    if (checked) setRutaContextoId(id);
  };


  const toggleModuloParametrizar = (modulePath: string, checked: boolean): void => {
    if (checked) {
      const match = moduleRouteMatches.find((m) => normalizePathKey(m.path) === normalizePathKey(modulePath));
      setModuloParametrizarPath(modulePath);
      if (match?.route) {
        setSelectedRutas({ [match.route.id]: true });
        setRutaContextoId(match.route.id);
      } else {
        setSelectedRutas({});
        setRutaContextoId(null);
      }
      return;
    }
    else setModuloParametrizarPath((prev) => (prev === modulePath ? null : prev));
  };


  const toggleUsuario = (id: string, checked: boolean): void => {
    setSelectedUsuarios((prev) => ({ ...prev, [id]: checked }));
  };


  const toggleTenantGlobal = (id: string, checked: boolean): void => {
    setSelectedTenantGlobales((prev) => ({ ...prev, [id]: checked }));
  };


  const selectAllTenantGlobalVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedTenantGlobales };
    filteredTenantGlobales.forEach((t) => {
      next[t.iud] = checked;
    });
    setSelectedTenantGlobales(next);
  };


  const selectAllSaArbolVisible = (checked: boolean): void => {
    const ids = saArbolRama.map((t) => normalizarIdApi(t.iud)).filter(Boolean);
    if (!ids.length) return;
    setSelectedSaIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = checked;
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      void refreshRamasSeleccionadas(marcados);
      return next;
    });
  };


  const selectAllRutasVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedRutas };
    filteredRutas.forEach((r) => {
      next[r.id] = checked;
    });
    setSelectedRutas(next);
    if (checked && filteredRutas.length) setRutaContextoId(filteredRutas[0].id);
  };


  const selectAllUsuariosVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedUsuarios };
    filteredUsuarios.forEach((u) => {
      next[u.iud] = checked;
    });
    setSelectedUsuarios(next);
  };


  const buildPayload = (): InventarioFormulariosTenantSavePayload => {
    const rutaIds = Object.entries(selectedRutas).filter(([, v]) => v).map(([k]) => k);
    const usuarioIds = Object.entries(selectedUsuarios).filter(([, v]) => v).map(([k]) => k);
    const meta = new Map(rows.map((r) => [r.id, r]));
    const modoAsignacion: 'USUARIO' = 'USUARIO';
    return {
      modoAsignacion,
      habilitado: true,
      soloDios: false,
      tenantIds: [] as string[],
      usuarioIds,
      rutas: rutaIds.map((id) => {
        const r = meta.get(id);
        return {
          rutaId: id,
          path: r?.path || '',
          name: r?.name || '',
          tipoNodo: r?.tipoNodo || '',
        };
      }),
    };
  };


  const ejecutarGuardado = async (
    payload: InventarioFormulariosTenantSavePayload,
    opts: { cerrarAutorizacion?: boolean; cerrarParametrizacion?: boolean } = {},
  ): Promise<void> => {
    const saIdsGuardar = resolverSaIdsParaGuardar();
    if (esDios && !saIdsGuardar.length) {
      toast.warning(
        usarSaMultiSelect && saIdsMarcados.length > 0
          ? 'El TenantSuperAdmin marcado no tiene un id válido. Vuelve a marcarlo en la lista.'
          : usarSaMultiSelect
            ? 'Marca al menos un TenantSuperAdmin en la lista (o usa «Marcar todos»).'
            : 'Elige un tenantSuperAdmin valido (rama con tenants y usuarios) antes de guardar.',
      );
      return;
    }

    const saTargets = esDios ? saIdsGuardar : saIdsGuardar.slice(0, 1);
    const usuariosFueraDeRama = payload.usuarioIds.filter(
      (uid) => !usuarioPerteneceAlgunaSaMarcada(uid, saTargets, usuarios),
    );
    if (saTargets.length > 1 && usuariosFueraDeRama.length) {
      toast.error(
        'Hay usuarios marcados que no pertenecen a ninguno de los Tenant SuperAdmin seleccionados. Quita esos usuarios o marca la rama correcta.',
      );
      return;
    }

    const rutaIds = payload.rutas.map((r) => r.rutaId);
    if (opts.cerrarAutorizacion) setOpenAutorizacion(false);
    if (opts.cerrarParametrizacion) setOpenParametrizacion(false);
    toast.info(
      `Guardando autorizaciones en segundo plano para ${saTargets.length} rama(s). Puedes continuar usando el aplicativo.`,
    );
    setSaving(true);
    try {
      const moduloSeleccionado = modules.find(
        (m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath || ''),
      );
      const tarjetaConfigBody =
        buildTarjetaConfigPayload(tarjetaSeleccionadaAutorizacion || tarjetaModuloActiva)
        ?? (moduloSeleccionado
          ? {
              tab: moduloSeleccionado.tab || null,
              moduloPath: moduloSeleccionado.path,
              tituloModulo: moduloSeleccionado.title,
              descripcionModulo: moduloSeleccionado.description || null,
            }
          : undefined);

      let totalActualizadas = 0;
      const todosFallos: Array<{ rutaId: string; ok: boolean; error?: string }> = [];

      if (saTargets.length > 1) {
        const { actualizadas, resultados } = await inventarioService.aplicarFormulariosAutorizacion({
          rutaIds,
          tenantIds: payload.tenantIds,
          usuarioIds: payload.usuarioIds,
          tenantSuperAdminId: saTargets[0],
          tenantSuperAdminIds: saTargets,
          tarjetaConfig: tarjetaConfigBody,
        });
        totalActualizadas = actualizadas;
        todosFallos.push(...resultados.filter((r) => !r.ok));
      } else {
        for (const idSa of saTargets) {
          const { actualizadas, resultados } = await inventarioService.aplicarFormulariosAutorizacion({
            rutaIds,
            tenantIds: payload.tenantIds,
            usuarioIds: payload.usuarioIds,
            tenantSuperAdminId: idSa,
            tarjetaConfig: tarjetaConfigBody,
          });
          totalActualizadas += actualizadas;
          todosFallos.push(...resultados.filter((r) => !r.ok));
        }
      }

      const fallos = todosFallos;
      if (totalActualizadas > 0) {
        toast.success(
          saTargets.length > 1
            ? `Actualizadas ${totalActualizadas} ruta(s) en ${saTargets.length} tenant(s) SuperAdmin.`
            : tarjetaConfigBody && !opts.cerrarAutorizacion
              ? `Parametrizacion de menu guardada (${totalActualizadas} ruta(s)).`
              : `Actualizadas ${totalActualizadas} ruta(s) via inventario.`,
        );
      }
      if (fallos.length) {
        toast.error(`${fallos.length} ruta(s) fallaron: ${fallos.map((f) => f.error || f.rutaId).join('; ')}`);
      }
      if (totalActualizadas > 0) {
        onFormulariosAutorizacionApplied?.();
        await refreshTarjetasConfig(seleccionSaId || saIdsGuardar[0]);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al guardar';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };


  const puedeGuardarParametrizacion = Boolean(
    esDios
    && !loading
    && !saving
    && (!modules.length || moduloParametrizarPath)
    && rutaIdsMarcados.length > 0
    && alcanceParametrizacionIds.length > 0,
  );


  const guardarParametrizacion = async (): Promise<void> => {
    if (!esDios) {
      toast.error('Se requiere rol DIOS para guardar parametrizacion de menu.');
      return;
    }
    if (modules.length > 0 && !moduloParametrizarPath) {
      toast.warning('Marca que modulo de inventario vas a parametrizar.');
      return;
    }
    const rutaIds = rutaIdsMarcados;
    if (!rutaIds.length) {
      toast.warning('Selecciona al menos un formulario o subformulario.');
      return;
    }

    const saIdsGuardar = alcanceParametrizacionIds;
    if (!saIdsGuardar.length) {
      toast.warning(
        'Sin alcance tenantSuperAdmin desde ConfigInventario. Abre el modal desde una tarjeta o con sesion que tenga ancla en el JWT.',
      );
      return;
    }

    const moduloSeleccionado = modules.find(
      (m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath || ''),
    );
    const tarjetaConfig = moduloSeleccionado
      ? {
          tab: moduloSeleccionado.tab || null,
          moduloPath: moduloSeleccionado.path,
          tituloModulo: moduloSeleccionado.title,
          descripcionModulo: moduloSeleccionado.description || null,
        }
      : tarjetaSeleccionadaAutorizacion
        ? buildTarjetaConfigPayload(tarjetaSeleccionadaAutorizacion)
        : undefined;

    if (!tarjetaConfig?.moduloPath && !tarjetaConfig?.tituloModulo) {
      toast.warning('No se pudo construir la metadata del modulo para la tarjeta.');
      return;
    }

    setSaving(true);
    try {
      let totalUpserted = 0;
      for (const saId of saIdsGuardar) {
        const { upserted } = await inventarioService.guardarParametrizacionTarjeta({
          rutaIds,
          tenantSuperAdminId: saId,
          tarjetaConfig,
        });
        totalUpserted += upserted;
      }
      if (totalUpserted > 0) {
        toast.success(
          `Parametrizacion guardada en inventarioconfigtarjetas (${totalUpserted} tarjeta(s)). Ahora abre Autorizacion de formulario para asignar usuarios.`,
        );
        onFormulariosAutorizacionApplied?.();
        await refreshTarjetasConfig(saIdsGuardar[0]);
      } else {
        toast.info('Sin cambios en inventarioconfigtarjetas.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error
        ? e.message.replace(/^\[\d+\]\s*/, '')
        : 'Error al guardar parametrizacion';
      if (/ya se encuentra parametrizada/i.test(msg)) {
        toast.warning(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setSaving(false);
    }
  };


  const guardar = async (): Promise<void> => {
    if (!esDios) {
      toast.error('Se requiere rol DIOS para guardar formulariosConfig.');
      return;
    }
    const payload = buildPayload();
    if (!payload.rutas.length && tarjetaSeleccionadaAutorizacion) {
      const rutaIdTarjeta = resolverRutaIdDesdeTarjetaConfig(tarjetaSeleccionadaAutorizacion, rows);
      if (rutaIdTarjeta) {
        const row = rows.find((r) => normalizarIdApi(r.id) === rutaIdTarjeta);
        payload.rutas = [{
          rutaId: rutaIdTarjeta,
          path: row?.path || tarjetaSeleccionadaAutorizacion.path || '',
          name: row?.name || tarjetaSeleccionadaAutorizacion.titulo || '',
          tipoNodo: row?.tipoNodo || '',
        }];
      }
    }
    if (
      modules.length > 0
      && !moduloParametrizarPath
      && !selectedTarjetaConfigId
      && !tarjetaSeleccionadaAutorizacion
    ) {
      toast.warning('Marca que modulo de inventario vas a parametrizar o elige una tarjeta guardada.');
      return;
    }
    if (!payload.rutas.length) {
      toast.warning('Selecciona al menos un formulario o subformulario.');
      return;
    }
    if (!payload.usuarioIds.length) {
      toast.warning('Selecciona al menos un usuario autorizado (rol con tenantSuperAdmin en jerarquia corporativa).');
      return;
    }

    await ejecutarGuardado(payload, { cerrarAutorizacion: true });
  };

  return {
    openParametrizacion,
    openAutorizacion,
    setOpenParametrizacion,
    setOpenAutorizacion,
    moduleRouteMatches,
    rutaContextoRow,
    tituloCatalogoParaContexto,
    moduloParametrizarInfo,
    moduloParametrizarTieneRuta,
    tarjetaSeleccionadaAutorizacion,
    tarjetaModuloActiva,
    refreshRamasSeleccionadas,
    aplicarAlcanceDesdeTarjetaConfig,
    usarSaMultiSelect,
    saIdsMarcados,
    filteredTarjetasConfigAuth,
    filteredRutas,
    filteredTenantGlobales,
    filteredTenantSuperAdmins,
    toggleSa,
    selectAllSaVisible,
    filteredUsuarios,
    rutaIdsMarcados,
    alcanceParametrizacionIds,
    alcanceParametrizacionLabel,
    mostrarSelectorSaEnAutorizacion,
    toggleRuta,
    toggleModuloParametrizar,
    toggleUsuario,
    toggleTenantGlobal,
    selectAllTenantGlobalVisible,
    selectAllSaArbolVisible,
    selectAllRutasVisible,
    selectAllUsuariosVisible,
    puedeGuardarParametrizacion,
    guardarParametrizacion,
    guardar,
    needleRutas,
    setNeedleRutas,
    needleSa,
    setNeedleSa,
    needleTenantGlobal,
    setNeedleTenantGlobal,
    needleUsuario,
    setNeedleUsuario,
    loading,
    saving,
    rows,
    selectedRutas,
    setSelectedRutas,
    tenantGlobales,
    tenantSuperAdmins,
    saArbolRama,
    jerarquiaSaCounters,
    usuarios,
    selectedUsuarios,
    seleccionSaId,
    selectedSaIds,
    setSelectedSaIds,
    selectedTenantGlobales,
    tarjetasConfig,
    selectedTarjetaConfigId,
    needleTarjetasConfig,
    setNeedleTarjetasConfig,
    esDios,
    meta,
    rutaContextoId,
    setRutaContextoId,
    moduloParametrizarPath,
  };
}

/** Forma del estado y acciones que devuelve `useInventarioFormulariosTenantModal` (la usan los componentes de sección). */
export type InventarioFormulariosTenantModalEstado = ReturnType<typeof useInventarioFormulariosTenantModal>;
