import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { upsertGobernanzaModulo, desactivarGobernanzaModulo, sembrarGobernanzaModulosCatalogo, sincronizarGobernanzaApiConsumo, fetchGobernanzaModuloFiltrosOpciones, fetchGobernanzaModuloConfigs } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import { puedeAutorizarModuloConfig, puedeEliminarModuloConfig, normalizarIdFiltro, toCheckedMap, idsFromChecked, mergeTenantGlobales, mergeUsuarios, type ModuloConfigDestino } from '@/app/services/gobernanza/moduloConfigFormulario';
import { tieneAlcancesParametrizados } from '@/app/services/gobernanza/support/gobernanzaModuloAlcance';
import type { GobernanzaFiltroTenantGlobalOpcion, GobernanzaFiltroTenantSuperAdminOpcion, GobernanzaFiltroUsuarioOpcion, GobernanzaModuloConfigApi, GobernanzaModuloFiltrosVistaApi } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Orquesta catalogos/autorizaciones. El constructor puro legacy se inyecta sin importar la UI. */
export function useGobernanzaModuloConfig({ refresh, buildPayload }: {
  refresh: () => Promise<void>;
  buildPayload: (config: GobernanzaModuloConfigApi, filtros: GobernanzaModuloFiltrosVistaApi) => Parameters<typeof upsertGobernanzaModulo>[0] | null;
}) {
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [sembrando, setSembrando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [dialogOpen, cambiarDialogOpen] = useState(false);
  const [dialogVersion, setDialogVersion] = useState(0);
  const [dialogSlug, setDialogSlug] = useState('tenant');
  const [dialogConfig, setDialogConfig] = useState<GobernanzaModuloConfigApi | null>(null);
  const [cargandoDialogConfig, setCargandoDialogConfig] = useState(false);
  const [dialogConfigError, setDialogConfigError] = useState<string | null>(null);
  const [catalogoLoading, setCatalogoLoading] = useState(false);
  const [ramaLoading, setRamaLoading] = useState(false);
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  const [tenantGlobales, setTenantGlobales] = useState<GobernanzaFiltroTenantGlobalOpcion[]>([]);
  const [usuarios, setUsuarios] = useState<GobernanzaFiltroUsuarioOpcion[]>([]);
  const [selectedSaIds, setSelectedSaIds] = useState<Record<string, boolean>>({});
  const [selectedTgIds, setSelectedTgIds] = useState<Record<string, boolean>>({});
  const [selectedUsuarioIds, setSelectedUsuarioIds] = useState<Record<string, boolean>>({});
  const [needleUsuario, setNeedleUsuario] = useState('');
  const activo = useRef(false), version = useRef(0), lecturaRama = useRef(0), operacion = useRef(false);
  useEffect(() => {
    activo.current = true;
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- los refs son contadores/banderas de vigencia (no nodos del DOM): la limpieza debe invalidar el valor ACTUAL
      activo.current = false; ++version.current; ++lecturaRama.current;
    };
  }, []);
  const actual = (token: number) => activo.current && version.current === token;
  const setDialogOpen = (open: boolean) => {
    if (!open) {
      ++version.current; ++lecturaRama.current;
      setDialogConfig(null); setDialogConfigError(null);
      setCatalogoLoading(false); setRamaLoading(false); setCargandoDialogConfig(false);
    }
    cambiarDialogOpen(open);
  };
  const loadFiltrosCatalogo = async (token = version.current) => {
    setCatalogoLoading(true);
    try {
      const data = await fetchGobernanzaModuloFiltrosOpciones();
      if (actual(token)) setTenantSuperAdmins(data?.tenantSuperAdmins ?? []);
    } catch (error) { if (actual(token)) toast.error(error instanceof Error ? error.message : 'Error al cargar tenantSuperAdmin'); }
    finally { if (actual(token)) setCatalogoLoading(false); }
  };
  const saIdsMarcados = useMemo(() => idsFromChecked(selectedSaIds), [selectedSaIds]);
  /** Clave estable de los SA marcados: el efecto de rama solo se re-ejecuta si cambia el conjunto. */
  const saIdsClave = saIdsMarcados.join(',');
  // Reinicio de la rama al cambiar apertura/versión/SA marcados: se ajusta durante el render (mismas entradas que el
  // efecto de abajo) en lugar de hacer setState síncrono dentro del efecto. El indicador queda encendido solo si el
  // efecto va a pedir la rama (diálogo abierto y al menos un SA marcado).
  const claveRama = `${dialogOpen ? 1 : 0}|${dialogVersion}|${saIdsClave}`;
  const [claveRamaPrevia, setClaveRamaPrevia] = useState(claveRama);
  if (claveRamaPrevia !== claveRama) {
    setClaveRamaPrevia(claveRama);
    setTenantGlobales([]); setUsuarios([]); setRamaLoading(dialogOpen && saIdsMarcados.length > 0);
  }
  useEffect(() => {
    const token = version.current, lectura = ++lecturaRama.current;
    let vigente = true;
    if (!dialogOpen || !saIdsMarcados.length) return;
    const valida = () => vigente && actual(token) && lectura === lecturaRama.current;
    void Promise.all(saIdsMarcados.map(id => fetchGobernanzaModuloFiltrosOpciones(id)))
      .then(responses => {
        if (!valida()) return;
        setTenantGlobales(mergeTenantGlobales(responses.map(r => r?.tenantGlobales ?? [])));
        const merged = mergeUsuarios(responses.map(r => r?.usuarios ?? [])); setUsuarios(merged);
        if (!merged.length) {
          const diag = responses[responses.length - 1]?.meta?.diagnosticoRamaUsuarios;
          toast.info(`Sin usuarios en rama para el SA seleccionado${diag?.documentosRegisCandidatos != null ? ` · candidatos Regis: ${diag.documentosRegisCandidatos}` : ''}.`);
        }
      }).catch(error => { if (valida()) toast.error(error instanceof Error ? error.message : 'Error al cargar filtros'); })
      .finally(() => { if (valida()) setRamaLoading(false); });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se usa saIdsClave (misma información, estable por valor) para no repetir la petición cuando solo cambia la identidad del arreglo
  }, [dialogOpen, dialogVersion, saIdsClave]);
  const toggleSa = (id: string, checked: boolean) => {
    const norm = normalizarIdFiltro(id); if (!norm) return;
    ++lecturaRama.current;
    setSelectedSaIds(prev => { const next = { ...prev, [norm]: checked }; if (!checked) delete next[norm]; return next; });
  };
  const abrirAutorizar = (item: ModuloConfigDestino) => {
    if (!activo.current) return;
    if (!puedeAutorizarModuloConfig(item)) { toast.warning('Publica el menú con «Parametrizar menú» antes de autorizar.'); return; }
    const token = ++version.current;
    ++lecturaRama.current; setDialogVersion(token);
    const fv = item.filtrosVista ?? { tenantSuperAdminIds: [], tenantGlobalIds: [], usuarioIds: [] };
    setDialogSlug(item.slug); setDialogConfig(null); setDialogConfigError(null); setNeedleUsuario(''); setTenantSuperAdmins([]);
    setSelectedSaIds(toCheckedMap(fv.tenantSuperAdminIds)); setSelectedTgIds(toCheckedMap(fv.tenantGlobalIds)); setSelectedUsuarioIds(toCheckedMap(fv.usuarioIds));
    cambiarDialogOpen(true); setCargandoDialogConfig(true);
    // La rama se carga solo por el efecto; antes se solicitaba dos veces durante la apertura.
    void loadFiltrosCatalogo(token);
    void fetchGobernanzaModuloConfigs(item.section).then(({ configs }) => {
      if (!actual(token)) return;
      const cfg = configs.find(c => c.slug === item.slug) ?? configs.find(c => String(c.rutaId || '') === String(item.rutaId || '')) ?? null;
      if (!cfg?.rutaId) { setDialogConfigError('No se encontró el módulo en gobernanzaModuloConfigs.'); return; }
      setDialogConfig(cfg);
    }).catch(error => { if (actual(token)) setDialogConfigError(error instanceof Error ? error.message : 'Error al cargar catálogo'); })
      .finally(() => { if (actual(token)) setCargandoDialogConfig(false); });
  };
  const guardarAutorizacion = async () => {
    if (!actual(dialogVersion) || !dialogOpen || operacion.current) return;
    if (!dialogConfig) { toast.error(dialogConfigError || 'El módulo no está publicado en gobernanzaModuloConfigs.'); return; }
    const filtros = { tenantSuperAdminIds: idsFromChecked(selectedSaIds), tenantGlobalIds: idsFromChecked(selectedTgIds), usuarioIds: idsFromChecked(selectedUsuarioIds) };
    if (!tieneAlcancesParametrizados(filtros)) { toast.warning('Parametriza al menos un alcance (tenant SA, tenant global o usuario) antes de autorizar.'); return; }
    const body = buildPayload(dialogConfig, filtros);
    if (!body) { toast.error('El módulo no tiene formulario ni acciones publicadas. Use «Parametrizar menú».'); return; }
    const token = version.current;
    operacion.current = true; setBusySlug(dialogSlug);
    try {
      await upsertGobernanzaModulo(body);
      if (!actual(token)) return;
      toast.success(`Alcance de «${String(dialogConfig.nombre || dialogConfig.label || dialogSlug).trim()}» guardado en gobernanzaModuloConfigs.`);
      setDialogOpen(false); await refresh();
    } catch (error) { if (actual(token)) toast.error(error instanceof Error ? error.message : 'Error al guardar autorización'); }
    finally { operacion.current = false; if (activo.current) setBusySlug(null); }
  };
  const sembrarCatalogo = async () => {
    if (!activo.current || operacion.current) return;
    operacion.current = true; setSembrando(true);
    try {
      const data = await sembrarGobernanzaModulosCatalogo(); if (!activo.current) return;
      const n = data?.totalSembrados ?? 0, omit = data?.omitidos?.length ?? 0;
      if (n > 0) toast.success(`Catálogo sembrado: ${n} módulo(s).`);
      if (omit > 0) toast.warning(`${omit} módulo(s) sin ruta en rutasSeguridad.`);
      if (!n && !omit) toast.info('No hubo cambios al sembrar.');
      await refresh();
    } catch (error) { if (activo.current) toast.error(error instanceof Error ? error.message : 'Error al sembrar catálogo'); }
    finally { operacion.current = false; if (activo.current) setSembrando(false); }
  };
  const sincronizarApis = async () => {
    if (!activo.current || operacion.current) return;
    operacion.current = true; setSincronizando(true);
    try {
      const data = await sincronizarGobernanzaApiConsumo(); if (!activo.current) return;
      toast.success([`${data.sincronizadas} API(s) vinculada(s)`, data.creadas > 0 ? `${data.creadas} nueva(s)` : null, data.actualizadas > 0 ? `${data.actualizadas} actualizada(s)` : null].filter(Boolean).join(' · '));
      if (data.omitidasSinPath > 0) toast.warning(`${data.omitidasSinPath} acción(es) sin path API en el módulo.`);
      if (data.configsSinRuta > 0) toast.warning(`${data.configsSinRuta} módulo(s) sin rutaId en rutaseguridads.`);
      if (data.conflictos?.length) toast.warning(`${data.conflictos.length} conflicto(s): mismo path+method con otro formulario.`);
    } catch (error) { if (activo.current) toast.error(error instanceof Error ? error.message : 'Error al sincronizar APIs'); }
    finally { operacion.current = false; if (activo.current) setSincronizando(false); }
  };
  const eliminarModulo = async (item: ModuloConfigDestino, definitivo = false) => {
    if (!activo.current || operacion.current) return;
    if (!puedeEliminarModuloConfig(item)) { toast.warning('Este módulo aún no está publicado en gobernanzaModuloConfigs.'); return; }
    operacion.current = true; setBusySlug(item.slug);
    try {
      await desactivarGobernanzaModulo(item.slug, definitivo); if (!activo.current) return;
      toast.success(`Módulo «${item.slug}» ${definitivo ? 'eliminado definitivamente' : 'desactivado'}.`); await refresh();
    } catch (error) { if (activo.current) toast.error(error instanceof Error ? error.message : 'Error al eliminar'); }
    finally { operacion.current = false; if (activo.current) setBusySlug(null); }
  };
  const usuariosFiltrados = useMemo(() => usuarios.filter(u => !needleUsuario.trim() || `${u.nombre} ${u.correo}`.toLowerCase().includes(needleUsuario.trim().toLowerCase())), [usuarios, needleUsuario]);
  return {
    busySlug, sembrando, sincronizando, dialogOpen, setDialogOpen, dialogSlug, dialogConfig, cargandoDialogConfig, dialogConfigError,
    filtrosLoading: catalogoLoading || ramaLoading, tenantSuperAdmins, tenantGlobales, usuariosFiltrados, selectedSaIds,
    selectedTgIds, setSelectedTgIds, selectedUsuarioIds, setSelectedUsuarioIds, needleUsuario, setNeedleUsuario,
    saIdsMarcados, toggleSa, abrirAutorizar, guardarAutorizacion, sembrarCatalogo, sincronizarApis, eliminarModulo,
    alcancesSeleccionados: idsFromChecked(selectedSaIds).length + idsFromChecked(selectedTgIds).length + idsFromChecked(selectedUsuarioIds).length,
  };
}
