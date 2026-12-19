import { useLecturaVigente } from '@/app/hooks/gobernanza/useLecturaVigente';
import { consultarRamas } from '@/app/application/gobernanza/lecturas';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { esRolPrincipalSesionDios } from '@/app/utils/esDios';
import { useGobernanzaModulosCatalogo, type GobernanzaModuloGridItem } from '@/app/hooks/gobernanza/useGobernanzaModulosCatalogo';
import {
  upsertGobernanzaModulo,
  desactivarGobernanzaModulo,
  sembrarGobernanzaModulosCatalogo,
  sincronizarGobernanzaApiConsumo,
  fetchGobernanzaModuloFiltrosOpciones,
  fetchGobernanzaModuloConfigs,
} from '@/app/services/gobernanza/support/gobernanzaModuloService';
import {
  buildGobernanzaModuloAutorizacionPayload,
} from '@/app/services/gobernanza/support/gobernanzaModuloSeedPayload';
import { accionesCatalogDesdeConfig } from '@/app/services/gobernanza/support/gobernanzaModuloParametrizarOpciones';
import { getGobernanzaModuloCatalogoLocal, normalizeGobernanzaModuloSlug } from '@/app/config/gobernanza/support/gobernanzaModulosCatalog';
import type {
  GobernanzaFiltroTenantGlobalOpcion,
  GobernanzaFiltroTenantSuperAdminOpcion,
  GobernanzaFiltroUsuarioOpcion,
  GobernanzaModuloConfigApi,
  GobernanzaModuloFiltrosVistaApi,
} from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import {
  tieneAlcancesParametrizados,
} from '@/app/services/gobernanza/support/gobernanzaModuloAlcance';
import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';

export function resolveParametrizarSlug(item: Pick<GobernanzaModuloGridItem, 'slug' | 'section'>): string {
  const normalized = normalizeGobernanzaModuloSlug(item.slug);
  const local = getGobernanzaModuloCatalogoLocal(normalized);
  return local?.slug ?? item.section ?? normalized;
}

export function resolveParametrizarMenuPath(item: Pick<GobernanzaModuloGridItem, 'menuPath' | 'path'>): string | null {
  return item.menuPath?.trim() || item.path?.trim() || null;
}

export function puedeAutorizarModuloConfig(item: GobernanzaModuloGridItem): boolean {
  return Boolean(item.registradoEnBd && item.rutaId);
}

export function tituloAutorizarModulo(item: GobernanzaModuloGridItem): string {
  if (!item.registradoEnBd || !item.rutaId) {
    return item.registradoEnBd
      ? 'Actualiza el menú antes de autorizar.'
      : 'Publica el menú con «Parametrizar menú» antes de autorizar.';
  }
  if (!tieneAlcancesParametrizados(item.filtrosVista)) {
    return 'Asigna alcance de visualización (tenant SA, TG o usuarios).';
  }
  return 'Actualizar alcance de visualización sobre el módulo publicado';
}

export function puedeEliminarModuloConfig(item: GobernanzaModuloGridItem): boolean {
  return Boolean(item.moduloId || item.registradoEnBd);
}

export function tituloEliminarModulo(item: GobernanzaModuloGridItem): string {
  if (puedeEliminarModuloConfig(item)) {
    return 'Desactivar registro en gobernanzaModuloConfigs';
  }
  return 'Módulo solo en catálogo local. Publica con Parametrizar menú o Importar catálogo.';
}

export function normalizarIdFiltro(id: string | null | undefined): string {
  const norm = normalizePublicIdForApi(id);
  return isOpaqueDocumentId(norm) ? norm : '';
}

export function toCheckedMap(ids: string[]): Record<string, boolean> {
  const m: Record<string, boolean> = {};
  for (const id of ids) {
    const norm = normalizarIdFiltro(id);
    if (norm) m[norm] = true;
  }
  return m;
}

export function idsFromChecked(map: Record<string, boolean>): string[] {
  return Object.entries(map)
    .filter(([, v]) => v)
    .map(([k]) => k);
}

export function mergeTenantGlobales(
  listas: GobernanzaFiltroTenantGlobalOpcion[][]
): GobernanzaFiltroTenantGlobalOpcion[] {
  const seen = new Set<string>();
  const out: GobernanzaFiltroTenantGlobalOpcion[] = [];
  for (const lista of listas) {
    for (const t of lista) {
      if (!t.iud || seen.has(t.iud)) continue;
      seen.add(t.iud);
      out.push(t);
    }
  }
  return out.sort((a, b) => a.label.localeCompare(b.label));
}

export function mergeUsuarios(listas: GobernanzaFiltroUsuarioOpcion[][]): GobernanzaFiltroUsuarioOpcion[] {
  const seen = new Set<string>();
  const out: GobernanzaFiltroUsuarioOpcion[] = [];
  for (const lista of listas) {
    for (const u of lista) {
      if (!u.iud || seen.has(u.iud)) continue;
      seen.add(u.iud);
      out.push(u);
    }
  }
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export function useGobernanzaModuloConfigView() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const esDios = esRolPrincipalSesionDios(user);

  const { grid, loading, modulosDesdeApi, refresh } = useGobernanzaModulosCatalogo();
  const parametrizarSectionSlug = useMemo(
    () => (grid[0] ? resolveParametrizarSlug(grid[0]) : 'permisos'),
    [grid]
  );
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [sembrando, setSembrando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogSlug, setDialogSlug] = useState('tenant');
  const [dialogConfig, setDialogConfig] = useState<GobernanzaModuloConfigApi | null>(null);
  const [cargandoDialogConfig, setCargandoDialogConfig] = useState(false);
  const [dialogConfigError, setDialogConfigError] = useState<string | null>(null);

  const accionesCatalogoPublicadas = useMemo(
    () => accionesCatalogDesdeConfig(dialogConfig),
    [dialogConfig]
  );

  const lecturaRamas = useLecturaVigente();
  const lecturaCatalogo = useLecturaVigente();
  const lecturaConfig = useLecturaVigente();
  const [ramasLoading, setRamasLoading] = useState(false);
  const [catalogoLoading, setFiltrosLoading] = useState(false);
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  const [tenantGlobales, setTenantGlobales] = useState<GobernanzaFiltroTenantGlobalOpcion[]>([]);
  const [usuarios, setUsuarios] = useState<GobernanzaFiltroUsuarioOpcion[]>([]);
  const [selectedSaIds, setSelectedSaIds] = useState<Record<string, boolean>>({});
  const [selectedTgIds, setSelectedTgIds] = useState<Record<string, boolean>>({});
  const [selectedUsuarioIds, setSelectedUsuarioIds] = useState<Record<string, boolean>>({});
  const [needleUsuario, setNeedleUsuario] = useState('');

  const refreshRamasFiltros = useCallback(async (saIds: string[]) => {
    const vigente = lecturaRamas.iniciar();
    setTenantGlobales([]);
    setUsuarios([]);
    const valid = [
      ...new Set(
        saIds.map((id) => normalizarIdFiltro(id)).filter(Boolean),
      ),
    ];
    if (!valid.length) {
      setRamasLoading(false);
      return;
    }
    setRamasLoading(true);
    try {
      const responses = await consultarRamas(valid, (id) => fetchGobernanzaModuloFiltrosOpciones(id), vigente);
      if (!vigente()) return;
      setTenantGlobales(mergeTenantGlobales(responses.map((r) => r?.tenantGlobales ?? [])));
      const mergedUsuarios = mergeUsuarios(responses.map((r) => r?.usuarios ?? []));
      setUsuarios(mergedUsuarios);
      if (mergedUsuarios.length === 0) {
        const diag = responses[responses.length - 1]?.meta?.diagnosticoRamaUsuarios;
        toast.info(
          `Sin usuarios en rama para el SA seleccionado${diag?.documentosRegisCandidatos != null ? ` · candidatos Regis: ${diag.documentosRegisCandidatos}` : ''}.`,
        );
      }
    } catch (err: unknown) {
      if (vigente()) toast.error(err instanceof Error ? err.message : 'Error al cargar filtros');
    } finally {
      if (vigente()) setRamasLoading(false);
    }
  }, [lecturaRamas]);

  const loadFiltrosCatalogo = useCallback(async () => {
    const vigente = lecturaCatalogo.iniciar();
    setFiltrosLoading(true);
    try {
      const data = await fetchGobernanzaModuloFiltrosOpciones();
      if (!vigente()) return;
      setTenantSuperAdmins(data?.tenantSuperAdmins ?? []);
    } catch (err: unknown) {
      if (vigente()) toast.error(err instanceof Error ? err.message : 'Error al cargar tenantSuperAdmin');
    } finally {
      if (vigente()) setFiltrosLoading(false);
    }
  }, [lecturaCatalogo]);

  const saIdsMarcados = useMemo(() => idsFromChecked(selectedSaIds), [selectedSaIds]);

  useEffect(() => {
    if (!dialogOpen) return;
    void refreshRamasFiltros(saIdsMarcados);
    return () => lecturaRamas.invalidar();
  }, [dialogOpen, saIdsMarcados, refreshRamasFiltros, lecturaRamas]);

  const usuariosFiltrados = useMemo(() => {
    const n = needleUsuario.trim().toLowerCase();
    if (!n) return usuarios;
    return usuarios.filter((u) => `${u.nombre} ${u.correo}`.toLowerCase().includes(n));
  }, [usuarios, needleUsuario]);

  const toggleSa = (id: string, checked: boolean) => {
    const norm = normalizarIdFiltro(id);
    if (!norm) return;
    setSelectedSaIds((prev) => {
      const next = { ...prev, [norm]: checked };
      if (!checked) delete next[norm];
      return next;
    });
  };

  const abrirAutorizar = (item: GobernanzaModuloGridItem) => {
    if (!puedeAutorizarModuloConfig(item)) {
      toast.warning('Publica el menú con «Parametrizar menú» antes de autorizar.');
      return;
    }
    const fv: GobernanzaModuloFiltrosVistaApi = item.filtrosVista ?? {
      tenantSuperAdminIds: [],
      tenantGlobalIds: [],
      usuarioIds: [],
    };
    setDialogSlug(item.slug);
    setDialogConfig(null);
    setDialogConfigError(null);
    setSelectedSaIds(toCheckedMap(fv.tenantSuperAdminIds));
    setSelectedTgIds(toCheckedMap(fv.tenantGlobalIds));
    setSelectedUsuarioIds(toCheckedMap(fv.usuarioIds));
    setDialogOpen(true);
    setCargandoDialogConfig(true);
    const vigente = lecturaConfig.iniciar();
    void loadFiltrosCatalogo();
    void fetchGobernanzaModuloConfigs(item.section)
      .then(({ configs }) => {
        if (!vigente()) return;
        const cfg =
          configs.find((c) => c.slug === item.slug)
          ?? configs.find((c) => String(c.rutaId || '') === String(item.rutaId || ''))
          ?? null;
        if (!cfg?.rutaId) {
          setDialogConfigError('No se encontró el módulo en gobernanzaModuloConfigs.');
          return;
        }
        setDialogConfig(cfg);
      })
      .catch((err: unknown) => {
        if (vigente()) setDialogConfigError(err instanceof Error ? err.message : 'Error al cargar catálogo');
      })
      .finally(() => {
        if (vigente()) setCargandoDialogConfig(false);
      });
  };

  const guardarAutorizacion = async () => {
    if (!dialogConfig) {
      toast.error(dialogConfigError || 'El módulo no está publicado en gobernanzaModuloConfigs.');
      return;
    }
    const filtrosVista: GobernanzaModuloFiltrosVistaApi = {
      tenantSuperAdminIds: idsFromChecked(selectedSaIds),
      tenantGlobalIds: idsFromChecked(selectedTgIds),
      usuarioIds: idsFromChecked(selectedUsuarioIds),
    };
    if (!tieneAlcancesParametrizados(filtrosVista)) {
      toast.warning(
        'Parametriza al menos un alcance (tenant SA, tenant global o usuario) antes de autorizar.'
      );
      return;
    }
    const body = buildGobernanzaModuloAutorizacionPayload(dialogConfig, filtrosVista);
    if (!body) {
      toast.error('El módulo no tiene formulario ni acciones publicadas. Use «Parametrizar menú».');
      return;
    }
    const nombre = String(dialogConfig.nombre || dialogConfig.label || dialogSlug).trim();
    setBusySlug(dialogSlug);
    try {
      await upsertGobernanzaModulo(body);
      toast.success(`Alcance de «${nombre}» guardado en gobernanzaModuloConfigs.`);
      setDialogOpen(false);
      await refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar autorización');
    } finally {
      setBusySlug(null);
    }
  };

  const sembrarCatalogo = async () => {
    setSembrando(true);
    try {
      const data = await sembrarGobernanzaModulosCatalogo();
      const n = data?.totalSembrados ?? 0;
      const omit = data?.omitidos?.length ?? 0;
      if (n > 0) toast.success(`Catálogo sembrado: ${n} módulo(s).`);
      if (omit > 0) {
        toast.warning(`${omit} módulo(s) sin ruta en rutasSeguridad.`);
      }
      if (!n && !omit) toast.info('No hubo cambios al sembrar.');
      await refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al sembrar catálogo');
    } finally {
      setSembrando(false);
    }
  };

  const sincronizarApis = async () => {
    setSincronizando(true);
    try {
      const data = await sincronizarGobernanzaApiConsumo();
      const partes = [
        `${data.sincronizadas} API(s) vinculada(s)`,
        data.creadas > 0 ? `${data.creadas} nueva(s)` : null,
        data.actualizadas > 0 ? `${data.actualizadas} actualizada(s)` : null,
      ].filter(Boolean);
      toast.success(partes.join(' · '));
      if (data.omitidasSinPath > 0) {
        toast.warning(`${data.omitidasSinPath} acción(es) sin path API en el módulo.`);
      }
      if (data.configsSinRuta > 0) {
        toast.warning(`${data.configsSinRuta} módulo(s) sin rutaId en rutaseguridads.`);
      }
      if (data.conflictos?.length) {
        toast.warning(
          `${data.conflictos.length} conflicto(s): mismo path+method con otro formulario.`
        );
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al sincronizar APIs');
    } finally {
      setSincronizando(false);
    }
  };

  const eliminarModulo = async (item: GobernanzaModuloGridItem) => {
    if (!puedeEliminarModuloConfig(item)) {
      toast.warning('Este módulo aún no está publicado en gobernanzaModuloConfigs.');
      return;
    }
    setBusySlug(item.slug);
    try {
      await desactivarGobernanzaModulo(item.slug);
      toast.success(`Módulo «${item.slug}» desactivado.`);
      await refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar');
    } finally {
      setBusySlug(null);
    }
  };

  const alcancesSeleccionados = useMemo(
    () =>
      idsFromChecked(selectedSaIds).length
      + idsFromChecked(selectedTgIds).length
      + idsFromChecked(selectedUsuarioIds).length,
    [selectedSaIds, selectedTgIds, selectedUsuarioIds]
  );

    return {
    navigate,
    esDios,
    grid,
    loading,
    modulosDesdeApi,
    refresh,
    parametrizarSectionSlug,
    busySlug,
    sembrando,
    sincronizando,
    dialogOpen,
    setDialogOpen,
    dialogSlug,
    dialogConfig,
    setDialogConfig,
    cargandoDialogConfig,
    dialogConfigError,
    setDialogConfigError,
    accionesCatalogoPublicadas,
    filtrosLoading: ramasLoading || catalogoLoading,
    tenantSuperAdmins,
    tenantGlobales,
    usuarios,
    selectedSaIds,
    selectedTgIds,
    setSelectedTgIds,
    selectedUsuarioIds,
    setSelectedUsuarioIds,
    needleUsuario,
    setNeedleUsuario,
    loadFiltrosCatalogo,
    saIdsMarcados,
    usuariosFiltrados,
    toggleSa,
    abrirAutorizar,
    guardarAutorizacion,
    sembrarCatalogo,
    sincronizarApis,
    eliminarModulo,
    alcancesSeleccionados,
  };
}
