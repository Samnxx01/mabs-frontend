import { useLecturaVigente } from '@/app/hooks/gobernanza/useLecturaVigente';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { invalidarCatalogoPoliticasRuntime, actualizarPoliticaRuntime, actualizarPoliticaRuntimePorId, eliminarPoliticaRuntime, eliminarPoliticaRuntimeCatalogoItem, fetchPoliticasRuntimeCatalogo, fetchPoliticasRuntimeOpciones, guardarPoliticaRuntimeCatalogoItem, simularPoliticaRuntime, type GuardarCatalogoItemPayload, type PoliticaRuntime, type PoliticaRuntimeApisDominio, type PoliticaRuntimeCatalogoCategoria, type PoliticaRuntimeCatalogoItem, type PoliticaRuntimeComportamientoCatalogoItem, type PoliticaRuntimeDecision, type PoliticaRuntimeOpciones, type PoliticaRuntimeBypassAlcanceOpcion } from '@/app/services/politicasRuntimeService';
import { actualizarPoliticaBypassPipeline, eliminarPoliticaBypassMotorEvento, eliminarPoliticaBypassPipeline, fetchCatalogoPipeline, guardarPoliticaBypassPipeline, guardarPoliticaBypassMotorEvento, type PoliticaBypassPipelineItem, type PoliticaBypassPipeline } from '@/app/services/politicaBypassService';
import { fetchCatalogoMotorEventosSg, guardarCatalogoMotorEventoSg, actualizarCatalogoMotorEventoSg, eliminarCatalogoMotorEventoSg, type CatalogoMotorEventoSgItem, type GuardarMotorEventoSgPayload } from '@/app/services/catalogoSegmentadoService';
import { NUEVA_POLITICA_VALUE, CATALOGO_POLITICAS, politicaId, parseListaCsv, normalizarIdApiOpcional, normalizarIdsApi, resolverIdCatalogo, sanitizarMetadata, scopeApisDominiosIds, referenciaDePolitica, scopeEntityId, idsFromMetadata, idsFromChecked, idsCheckedExistentes, checkedFromIds, resolverScopeTipo, TIPO_ACCION, MotorEventoDraft, PipelineDraft, esPoliticaBypassLike, inferirMotorSemanticaComportamiento, resolverMotorSemanticaComportamientoUi, CatalogoItemDraft, draftVacio, siguienteOrdenCatalogo, tabDeCategoria } from './politicasRuntimePanelTipos';

/**
 * Estado, efectos y acciones de PoliticasRuntimePanel. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePoliticasRuntimePanel() {
  const [politicas, setPoliticas] = useState<PoliticaRuntime[]>([]);

  const [opcionesRuntime, setOpcionesRuntime] = useState<PoliticaRuntimeOpciones | null>(null);

  const [loading, setLoading] = useState(true);

  const [simulando, setSimulando] = useState(false);

  const [guardando, setGuardando] = useState(false);

  const [codigo, setCodigo] = useState('');

  const [caPoliticaId, setCaPoliticaId] = useState('');

  const [tipo, setTipo] = useState('');

  const [efecto, setEfecto] = useState('');

  const [dominio, setDominio] = useState('');

  const [scopeSaIds, setScopeSaIds] = useState<string[]>([]);

  const [scopeTgIds, setScopeTgIds] = useState<string[]>([]);

  const [scopeTcIds, setScopeTcIds] = useState<string[]>([]);

  const [scopeUsuarioIds, setScopeUsuarioIds] = useState<string[]>([]);

  const [scopeParamOpen, setScopeParamOpen] = useState(false);

  const [scopeRefreshing, setScopeRefreshing] = useState(false);

  const [scopeDraftSa, setScopeDraftSa] = useState<Record<string, boolean>>({});

  const [scopeDraftTg, setScopeDraftTg] = useState<Record<string, boolean>>({});

  const [scopeDraftTc, setScopeDraftTc] = useState<Record<string, boolean>>({});

  const [scopeDraftUsuarios, setScopeDraftUsuarios] = useState<Record<string, boolean>>({});

  const [catalogoTipoEfectoOpen, setCatalogoTipoEfectoOpen] = useState(false);

  const [catalogoTipoEfectoTab, setCatalogoTipoEfectoTab] = useState<
    'CODIGO' | 'TIPOS' | 'EFECTOS' | 'REFERENCIA' | 'COMPORTAMIENTO' | 'MOTOR_EVENTO' | 'PIPELINES' | 'SEMANTICA_MOTOR'

  >('TIPOS');

  const [catalogoMotorEventosSg, setCatalogoMotorEventosSg] = useState<CatalogoMotorEventoSgItem[]>([]);

  const [catalogoPipelineItems, setCatalogoPipelineItems] = useState<PoliticaBypassPipelineItem[]>([]);

  const [motorEventoSgDraft, setMotorEventoSgDraft] = useState<(GuardarMotorEventoSgPayload & { esNuevo: boolean }) | null>(null);

  const [referencia, setReferencia] = useState('');

  const [motorEvento, setMotorEvento] = useState('');

  const [apisDominiosIds, setApisDominiosIds] = useState<string[]>([]);

  const [accionIds, setAccionIds] = useState<string[]>([]);

  const [recursoRutaId, setRecursoRutaId] = useState('');

  const [recursoFormulario, setRecursoFormulario] = useState('');

  const [filtroRuta, setFiltroRuta] = useState('');

  const [filtroAccion, setFiltroAccion] = useState('');

  const [decision, setDecision] = useState<PoliticaRuntimeDecision | null>(null);

  const [catalogosOpen, setCatalogosOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);

  const [creandoNueva, setCreandoNueva] = useState(false);

  const [catalogoActivo, setCatalogoActivo] = useState(CATALOGO_POLITICAS);

  const [politicaEditId, setPoliticaEditId] = useState('');

  const [itemDraft, setItemDraft] = useState<CatalogoItemDraft | null>(null);

  const [motorEventoDraft, setMotorEventoDraft] = useState<MotorEventoDraft | null>(null);

  const [pipelineDraft, setPipelineDraft] = useState<PipelineDraft | null>(null);

  const [guardandoItem, setGuardandoItem] = useState(false);


  const lectura = useLecturaVigente();
  const lecturaOpciones = useLecturaVigente();
  const lecturaScope = useLecturaVigente();
  const cargar = useCallback(async () => {
    const vigente = lectura.iniciar();
    const opcionesVigentes = lecturaOpciones.iniciar();
    setLoading(true);
    try {
      const [catalogo, opciones] = await Promise.all([
        fetchPoliticasRuntimeCatalogo(),
        fetchPoliticasRuntimeOpciones(),
      ]);
      if (!vigente()) return;
      setPoliticas(catalogo);
      if (opcionesVigentes()) setOpcionesRuntime(opciones);
    } catch (e: unknown) {
      if (vigente()) toast.error(e instanceof Error ? e.message : 'No se pudo cargar políticas runtime');
    } finally {
      if (vigente()) setLoading(false);
    }
  }, [lectura, lecturaOpciones]);


  const cargarMotorEventosSg = useCallback(async () => {
    try {
      const items = await fetchCatalogoMotorEventosSg();
      setCatalogoMotorEventosSg(items);
    } catch {
      // silencioso: la colección puede estar vacía en entornos nuevos
    }
  }, []);


  const cargarCatalogoPipeline = useCallback(async () => {
    try {
      const items = await fetchCatalogoPipeline();
      setCatalogoPipelineItems(items);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo cargar el catálogo de pipelines');
    }
  }, []);


  /** Recarga solo catálogos/opciones (tipos, efectos, rutas…) sin tocar la lista de políticas ni el formulario. */
  const recargarOpcionesCatalogo = useCallback(async () => {
    const vigente = lecturaOpciones.iniciar();
    try {
      const opciones = await fetchPoliticasRuntimeOpciones();
      if (vigente()) setOpcionesRuntime(opciones);
    } catch (e: unknown) {
      if (vigente()) toast.error(e instanceof Error ? e.message : 'No se pudo actualizar el catálogo');
    }
  }, [lecturaOpciones]);


  useEffect(() => {
    void cargar();
  }, [cargar]);


  useGobernanzaRealtime(({ scopes }) => {
    if (!scopes.includes('reglas')) return;
    invalidarCatalogoPoliticasRuntime();
    return cargar();
  });

  const politicasAgrupadas = useMemo(() => {
    const map = new Map<string, PoliticaRuntime[]>();
    politicas.forEach((p) => {
      const key = `${p.dominio || 'GENERAL'} · ${p.tipo || 'POLITICA'}`;
      const grupo = map.get(key);
      if (grupo) grupo.push(p);
      else map.set(key, [p]);
    });
    return [...map.entries()];
  }, [politicas]);


  const politicaSeleccionada = useMemo(
    () => politicas.find((p) => politicaId(p) === politicaEditId) ?? politicas.find((p) => p.codigo === codigo) ?? null,
    [politicas, codigo, politicaEditId]
  );



  const creandoPorCambioCodigo = false;



  const catalogoTiposBD = useMemo(
    () => opcionesRuntime?.catalogoTipos ?? [],
    [opcionesRuntime?.catalogoTipos]
  );


  const catalogoEfectosBD = useMemo(
    () => opcionesRuntime?.catalogoEfectos ?? [],
    [opcionesRuntime?.catalogoEfectos]
  );


  const catalogoReferenciasBD = useMemo(
    () => opcionesRuntime?.catalogoReferencias ?? [],
    [opcionesRuntime?.catalogoReferencias],
  );


  const catalogoComportamientosBD = useMemo(
    () => opcionesRuntime?.catalogoComportamientos ?? [],
    [opcionesRuntime?.catalogoComportamientos],
  );


  const catalogoSemanticasBD = useMemo(
    () => opcionesRuntime?.catalogoSemanticaMotor ?? [],
    [opcionesRuntime?.catalogoSemanticaMotor],
  );


  const motorSemanticasOpciones = useMemo(
    () => opcionesRuntime?.motorSemanticas ?? [],
    [opcionesRuntime?.motorSemanticas],
  );


  const tenantsScope = useMemo(
    () => opcionesRuntime?.tenantsScope ?? { tenantSuperAdmins: [], tenantGlobales: [], tenantCorporativos: [] },
    [opcionesRuntime?.tenantsScope],
  );


  const tenantGlobalesFiltradosDraft = useMemo(() => {
    const saSelected = idsFromChecked(scopeDraftSa);
    const all = tenantsScope.tenantGlobales;
    if (!saSelected.length) return all;
    return all.filter(
      (t) => !t.tenantSuperAdminId || saSelected.includes(t.tenantSuperAdminId),
    );
  }, [tenantsScope.tenantGlobales, scopeDraftSa]);


  const tenantCorporativosFiltradosDraft = useMemo(() => {
    const tgSelected = idsFromChecked(scopeDraftTg);
    const all = tenantsScope.tenantCorporativos;
    if (!tgSelected.length) return all;
    return all.filter(
      (t) => !t.tenantGlobalId || tgSelected.includes(t.tenantGlobalId),
    );
  }, [tenantsScope.tenantCorporativos, scopeDraftTg]);


  const usuariosOpciones = useMemo(
    () => opcionesRuntime?.usuarios ?? [],
    [opcionesRuntime?.usuarios],
  );


  const usuariosFiltradosScopeDraft = useMemo(() => {
    const saSet = new Set(idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins));
    const tgSet = new Set(idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales));
    const tcSet = new Set(idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos));
    const tgIdsRamaSa = new Set(
      tenantsScope.tenantGlobales
        .filter((t) => !saSet.size || (t.tenantSuperAdminId && saSet.has(String(t.tenantSuperAdminId))))
        .map((t) => String(t.id)),
    );
    const tcIdsRamaSa = new Set(
      tenantsScope.tenantCorporativos
        .filter((t) => !saSet.size || (t.tenantGlobalId && tgIdsRamaSa.has(String(t.tenantGlobalId))))
        .map((t) => String(t.id)),
    );
    const tcIdsRamaTg = new Set(
      tenantsScope.tenantCorporativos
        .filter((t) => !tgSet.size || (t.tenantGlobalId && tgSet.has(String(t.tenantGlobalId))))
        .map((t) => String(t.id)),
    );

    return usuariosOpciones.filter((u) => {
      const uSa = u.tenantSuperAdminId ? String(u.tenantSuperAdminId) : '';
      const uTg = u.tenantGlobalId ? String(u.tenantGlobalId) : '';
      const uTc = u.tenantCorporativoId ? String(u.tenantCorporativoId) : '';

      if (tcSet.size) {
        return Boolean(uTc && tcSet.has(uTc));
      }
      if (tgSet.size) {
        if (uTg && tgSet.has(uTg)) return true;
        if (uTc && tcIdsRamaTg.has(uTc)) return true;
        return false;
      }
      if (saSet.size) {
        if (uSa && saSet.has(uSa)) return true;
        if (uTg && tgIdsRamaSa.has(uTg)) return true;
        if (uTc && tcIdsRamaSa.has(uTc)) return true;
        return false;
      }
      return true;
    });
  }, [usuariosOpciones, scopeDraftSa, scopeDraftTg, scopeDraftTc, tenantsScope.tenantSuperAdmins, tenantsScope.tenantGlobales, tenantsScope.tenantCorporativos]);


  useEffect(() => {
    if (!scopeParamOpen) return;
    const seleccion = {
      tenantSuperAdminIds: idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins),
      tenantGlobalIds: idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales),
      tenantCorporativoIds: idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos),
    };
    console.info('[PoliticasRuntime][Alcance] Resultado del filtro de usuarios', {
      seleccion,
      usuariosRecibidos: usuariosOpciones.length,
      usuariosVisibles: usuariosFiltradosScopeDraft.length,
      asociacionesRecibidas: usuariosOpciones.map((u) => ({
        id: u.id,
        tenantSuperAdminId: u.tenantSuperAdminId ?? null,
        tenantGlobalId: u.tenantGlobalId ?? null,
        tenantCorporativoId: u.tenantCorporativoId ?? null,
      })),
      motivoSinResultados: usuariosOpciones.length === 0
        ? 'El backend devolvio usuarios=[]'
        : usuariosFiltradosScopeDraft.length === 0
          ? 'Los usuarios recibidos no coinciden con los IDs tenant seleccionados'
          : null,
    });
  }, [scopeParamOpen, scopeDraftSa, scopeDraftTg, scopeDraftTc, usuariosOpciones, usuariosFiltradosScopeDraft, tenantsScope.tenantSuperAdmins, tenantsScope.tenantGlobales, tenantsScope.tenantCorporativos]);


  const scopeResumenSa = useMemo(
    () => scopeSaIds.map((id) => tenantsScope.tenantSuperAdmins.find((t) => t.id === id)?.label || id),
    [scopeSaIds, tenantsScope.tenantSuperAdmins],
  );


  const scopeResumenTg = useMemo(
    () => scopeTgIds.map((id) => tenantsScope.tenantGlobales.find((t) => t.id === id)?.label || id),
    [scopeTgIds, tenantsScope.tenantGlobales],
  );


  const scopeResumenTc = useMemo(
    () => scopeTcIds.map((id) => tenantsScope.tenantCorporativos.find((t) => t.id === id)?.label || id),
    [scopeTcIds, tenantsScope.tenantCorporativos],
  );


  const scopeResumenUsuarios = useMemo(
    () => scopeUsuarioIds.map((id) => usuariosOpciones.find((u) => u.id === id)?.label || id),
    [scopeUsuarioIds, usuariosOpciones],
  );


  const apisDominiosCatalogo = useMemo(
    () => opcionesRuntime?.apisDominios ?? [],
    [opcionesRuntime?.apisDominios]
  );


  const apisDominiosSeleccionados = useMemo(
    () => apisDominiosIds.map((id) => apisDominiosCatalogo.find((d) => d.id === id)).filter(Boolean) as PoliticaRuntimeApisDominio[],
    [apisDominiosIds, apisDominiosCatalogo]
  );


  const bypassDominiosSeleccionados = useMemo(() => {
    const unicos = new Set<string>();
    for (const item of apisDominiosSeleccionados) {
      for (const dominioBypass of item.bypassDominios ?? []) {
        unicos.add(dominioBypass);
      }
    }
    return Array.from(unicos);
  }, [apisDominiosSeleccionados]);


  const referenciaSeleccionadas = useMemo(
    () => parseListaCsv(referencia),
    [referencia]
  );


  /** Referencias disponibles: catálogo + bypass de apisdominios + entradas manuales ya guardadas. */
  const referenciaOptions = useMemo(() => {
    const desdeApis = apisDominiosSeleccionados.flatMap((d) => d.bypassDominios ?? []);
    const desdeCatalogo = opcionesRuntime?.dominiosPolitica ?? [];
    return [...new Set([
      ...desdeApis,
      ...desdeCatalogo,
      ...referenciaSeleccionadas,
    ].map((v) => String(v).trim().toUpperCase()).filter(Boolean))].sort();
  }, [apisDominiosSeleccionados, opcionesRuntime?.dominiosPolitica, referenciaSeleccionadas]);


  const bypassAlcancesOpciones = useMemo(
    () => opcionesRuntime?.bypassAlcances ?? [],
    [opcionesRuntime?.bypassAlcances],
  );


  const pipelineOpciones = useMemo(() => (
    (opcionesRuntime?.bypassPipelines ?? [])
      .map((pipeline) => ({
        nombre: String(pipeline.nombre || '').trim().toUpperCase(),
        label: String(pipeline.label || pipeline.nombre || '').trim(),
        referencia: String(pipeline.referencia || '').trim().toUpperCase(),
        descripcion: String(pipeline.descripcion || '').trim(),
        orden: Number(pipeline.orden ?? 0),
      }))
      .filter((pipeline) => pipeline.nombre)
      .sort((a, b) => a.orden - b.orden || a.label.localeCompare(b.label))
  ), [opcionesRuntime?.bypassPipelines]);


  const normalizarPipelineMotorEvento = useCallback((value?: string | null): PoliticaBypassPipeline => {
    const key = String(value || '').trim().toUpperCase();
    if (key && pipelineOpciones.some((pipeline) => pipeline.nombre === key)) return key;
    return pipelineOpciones[0]?.nombre || key;
  }, [pipelineOpciones]);


  const etiquetaPipeline = useCallback((value?: string | null): string => {
    const key = normalizarPipelineMotorEvento(value);
    return pipelineOpciones.find((pipeline) => pipeline.nombre === key)?.label || key;
  }, [normalizarPipelineMotorEvento, pipelineOpciones]);


  const motorEventosPorPipeline = useMemo(() => {
    const grupos = new Map<PoliticaBypassPipeline, PoliticaRuntimeBypassAlcanceOpcion[]>(
      pipelineOpciones.map((pipeline) => [pipeline.nombre, []])
    );
    for (const item of bypassAlcancesOpciones) {
      const pipeline = normalizarPipelineMotorEvento(item.pipeline);
      if (!grupos.has(pipeline)) grupos.set(pipeline, []);
      grupos.get(pipeline)!.push(item);
    }
    return grupos;
  }, [bypassAlcancesOpciones, normalizarPipelineMotorEvento, pipelineOpciones]);


  const motorEventoPlaceholder = useMemo(() => {
    const ejemplos = bypassAlcancesOpciones.slice(0, 2).map((item) => item.etiqueta || item.nombre);
    return ejemplos.length ? `Ej: ${ejemplos.join(', ')}` : 'Selecciona motor evento por etiqueta';
  }, [bypassAlcancesOpciones]);


  const etiquetaMotorEvento = useCallback((nombre: string): string => {
    const key = nombre.trim().toUpperCase();
    const item = bypassAlcancesOpciones.find((i) => (i.nombre || i.alcance) === key);
    return item?.etiqueta || item?.label || key;
  }, [bypassAlcancesOpciones]);


  const sugerirReferenciaDesdeMotorEvento = useCallback((nombreMotor: string): void => {
    const key = nombreMotor.trim().toUpperCase();
    const motor = bypassAlcancesOpciones.find((i) => (i.nombre || i.alcance) === key);
    if (!motor?.dominio) return;
    const candidato = catalogoReferenciasBD.find(
      (r) => r.valor === motor.dominio
        || r.valor.startsWith(`${motor.dominio}_`)
        || r.valor.includes(motor.dominio),
    );
    if (candidato) {
      setDominio(candidato.valor);
      setReferencia(candidato.valor);
    }
  }, [bypassAlcancesOpciones, catalogoReferenciasBD]);


  const seleccionarMotorEvento = useCallback((nombre: string): void => {
    const key = nombre.trim().toUpperCase();
    setMotorEvento(key);
    sugerirReferenciaDesdeMotorEvento(key);
  }, [sugerirReferenciaDesdeMotorEvento]);


  const aplicarApisDominioPorDefecto = useCallback((): void => {
    const ctxId = normalizarIdApiOpcional(opcionesRuntime?.contexto?.apisDominiosId);
    if (ctxId) {
      setApisDominiosIds((prev) => (prev.length ? prev : [ctxId]));
      return;
    }
    if (apisDominiosCatalogo.length === 1) {
      const unico = normalizarIdApiOpcional(apisDominiosCatalogo[0].id);
      if (unico) {
        setApisDominiosIds((prev) => (prev.length ? prev : [unico]));
      }
    }
  }, [opcionesRuntime?.contexto?.apisDominiosId, apisDominiosCatalogo]);


  const aplicarScopeDesdePolitica = (politica: PoliticaRuntime | null | undefined): void => {
    const scope = (politica?.scope ?? {}) as Record<string, unknown>;
    const meta = (politica?.condiciones?.metadata ?? {}) as Record<string, unknown>;
    const sa = idsFromMetadata(meta, 'tenantSuperAdminIds');
    const tg = idsFromMetadata(meta, 'tenantGlobalIds');
    const tc = idsFromMetadata(meta, 'tenantCorporativoIds');
    const usuarios = idsFromMetadata(meta, 'usuarioIds');
    const usuarioScope = scopeEntityId(scope, 'usuarioId');
    setScopeSaIds(sa.length ? sa : [scopeEntityId(scope, 'tenantSuperAdmin')].filter(Boolean));
    setScopeTgIds(tg.length ? tg : [scopeEntityId(scope, 'tenantGlobal')].filter(Boolean));
    setScopeTcIds(tc.length ? tc : [scopeEntityId(scope, 'tenantCorporativo')].filter(Boolean));
    setScopeUsuarioIds(
      usuarios.length ? usuarios : (usuarioScope ? [usuarioScope] : []),
    );
  };


  const aplicarScopeJwtPorDefecto = (): void => {
    const ctx = opcionesRuntime?.contexto;
    const sa = String(ctx?.tenantSuperAdminId || '').trim();
    const tg = String(ctx?.tenantGlobalId || '').trim();
    const tc = String(ctx?.tenantCorporativoId || '').trim();
    setScopeSaIds((prev) => (prev.length ? prev : (sa ? [sa] : [])));
    setScopeTgIds((prev) => (prev.length ? prev : (tg ? [tg] : [])));
    setScopeTcIds((prev) => (prev.length ? prev : (tc ? [tc] : [])));
    aplicarApisDominioPorDefecto();
  };


  const refrescarOpcionesScope = async (): Promise<void> => {
    const vigente = lecturaOpciones.iniciar();
    const actual = lecturaScope.iniciar();
    setScopeRefreshing(true);
    try {
      const opciones = await fetchPoliticasRuntimeOpciones();
      if (!vigente()) return;
      setOpcionesRuntime(opciones);
      toast.success(`Usuarios actualizados: ${opciones.usuarios.length}`);
    } catch (e: unknown) {
      if (!vigente()) return;
      toast.error(e instanceof Error ? e.message : 'No se pudieron actualizar los usuarios del alcance');
    } finally {
      if (actual()) setScopeRefreshing(false);
    }
  };


  const abrirScopeParam = async (): Promise<void> => {
    setScopeDraftSa(checkedFromIds(scopeSaIds));
    setScopeDraftTg(checkedFromIds(scopeTgIds));
    setScopeDraftTc(checkedFromIds(scopeTcIds));
    setScopeDraftUsuarios(checkedFromIds(scopeUsuarioIds));
    setScopeParamOpen(true);
    await refrescarOpcionesScope();
  };


  const toggleScopeDraft = (
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
    id: string,
    checked: boolean,
  ): void => {
    setter((prev) => ({ ...prev, [id]: checked }));
  };


  const marcarTodosScopeDraft = (
    ids: string[],
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
  ): void => {
    setter(checkedFromIds(ids));
  };


  const limpiarScopeDraft = (
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
  ): void => {
    setter({});
  };


  const aplicarScopeParam = (): void => {
    const nextSa = idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins);
    const nextTg = idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales);
    const nextTc = idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos);
    const usuariosValidos = new Set(usuariosFiltradosScopeDraft.map((u) => u.id));
    const nextUsuarios = idsFromChecked(scopeDraftUsuarios).filter((id) => usuariosValidos.has(id));
    setScopeSaIds(nextSa);
    setScopeTgIds(nextTg);
    setScopeTcIds(nextTc);
    setScopeUsuarioIds(nextUsuarios);
    setScopeParamOpen(false);
  };


  const abrirCatalogoTipoEfecto = (
    tab: 'TIPOS' | 'EFECTOS' | 'REFERENCIA' | 'COMPORTAMIENTO' | 'MOTOR_EVENTO' = 'TIPOS',
  ): void => {
    setMotorEventoDraft(null);
    setCatalogoTipoEfectoTab(tab);
    setCatalogoTipoEfectoOpen(true);
  };


  const rutasCatalogo = useMemo(
    () => opcionesRuntime?.rutas ?? [],
    [opcionesRuntime?.rutas]
  );


  const accionesCatalogo = useMemo(
    () => opcionesRuntime?.acciones ?? [],
    [opcionesRuntime?.acciones]
  );


  const rutaSeleccionada = useMemo(
    () => rutasCatalogo.find((r) => r.id === recursoRutaId) ?? null,
    [rutasCatalogo, recursoRutaId]
  );


  const rutasFiltradas = useMemo(() => {
    const q = filtroRuta.trim().toLowerCase();
    if (!q) return rutasCatalogo;
    return rutasCatalogo.filter((r) =>
      r.label.toLowerCase().includes(q)
      || r.path.toLowerCase().includes(q)
      || r.name.toLowerCase().includes(q)
      || (r.component || '').toLowerCase().includes(q)
    );
  }, [rutasCatalogo, filtroRuta]);


  const accionesVisibles = useMemo(() => {
    const idsRuta = rutaSeleccionada?.accionIds ?? [];
    const base = idsRuta.length
      ? accionesCatalogo.filter((a) => idsRuta.includes(a.id))
      : accionesCatalogo;
    const q = filtroAccion.trim().toLowerCase();
    if (!q) return base;
    return base.filter((a) =>
      a.label.toLowerCase().includes(q)
      || a.method.toLowerCase().includes(q)
      || a.etiquetas.toLowerCase().includes(q)
    );
  }, [accionesCatalogo, rutaSeleccionada, filtroAccion]);


  const agregarReferencia = (value: string) => {
    const normalizado = value.trim().toUpperCase();
    if (!normalizado || referenciaSeleccionadas.includes(normalizado)) return;
    setReferencia([...referenciaSeleccionadas, normalizado].join(', '));
  };


  const agregarApisDominio = (id: string) => {
    const normalizado = normalizarIdApiOpcional(id);
    if (!normalizado || apisDominiosIds.includes(normalizado)) return;
    setApisDominiosIds((prev) => [...prev, normalizado]);
  };


  const onReferenciaChange = (value: string): void => {
    const normalizado = value.trim().toUpperCase();
    setDominio(normalizado);
    setReferencia(normalizado);
  };


  const toggleApisDominio = (id: string, checked: boolean): void => {
    const normalizado = normalizarIdApiOpcional(id);
    if (!normalizado) return;
    setApisDominiosIds((prev) => (
      checked
        ? (prev.includes(normalizado) ? prev : [...prev, normalizado])
        : prev.filter((item) => item !== normalizado)
    ));
  };


  const marcarTodosApisDominios = (): void => {
    setApisDominiosIds(apisDominiosCatalogo.map((item) => item.id));
  };


  const limpiarApisDominios = (): void => {
    setApisDominiosIds([]);
  };


  const aplicarApisDominioDesdeCatalogo = (id: string) => {
    agregarApisDominio(id);
    setCatalogosOpen(false);
  };


  useEffect(() => {
    if (!formOpen || !creandoNueva) return;
    aplicarScopeJwtPorDefecto();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formOpen, creandoNueva, opcionesRuntime?.contexto?.tenantSuperAdminId]);


  useEffect(() => {
    if (creandoNueva || !politicaSeleccionada || codigo === NUEVA_POLITICA_VALUE) return;
    setPoliticaEditId(politicaId(politicaSeleccionada));
    setCodigo(politicaSeleccionada.codigo || codigo);
    setCaPoliticaId(politicaSeleccionada.caPoliticaId || '');
    setTipo(politicaSeleccionada.tipo || tipo);
    setEfecto(politicaSeleccionada.efecto || efecto);
    const refsSel = referenciaDePolitica(politicaSeleccionada);
    setDominio(politicaSeleccionada.dominio || refsSel[0] || dominio);
    aplicarScopeDesdePolitica(politicaSeleccionada);
    setReferencia(referenciaDePolitica(politicaSeleccionada).join(', '));
    setApisDominiosIds(scopeApisDominiosIds(politicaSeleccionada));
    cargarMetadataAccion(politicaSeleccionada);
    cargarMetadataBypass(politicaSeleccionada);

  // Solo sincroniza cuando cambia la política seleccionada.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [politicaSeleccionada?._id, politicaSeleccionada?.codigo, creandoNueva]);


  const iniciarNuevaPolitica = () => {
    setCreandoNueva(true);
    setCaPoliticaId('');
    setPoliticaEditId('');
    setCodigo('');
    setTipo('');
    setEfecto('');
    setDominio('');
    setScopeSaIds([]);
    setScopeTgIds([]);
    setScopeTcIds([]);
    setScopeUsuarioIds([]);
    setReferencia('');
    setApisDominiosIds([]);
    setAccionIds([]);
    setRecursoRutaId('');
    setRecursoFormulario('');
    setFiltroRuta('');
    setFiltroAccion('');
    setMotorEvento('');
    setDecision(null);
  };


  const cargarMetadataBypass = (politica: PoliticaRuntime) => {
    const meta = (politica.condiciones?.metadata ?? {}) as { motorEvento?: string; alcance?: string };
    const motor = String(meta.motorEvento || meta.alcance || '').trim().toUpperCase();
    setMotorEvento(motor);
  };


  const cargarMetadataAccion = (politica: PoliticaRuntime) => {
    const meta = (politica.condiciones?.metadata ?? {}) as {
      accionIds?: string[];
      accionId?: string;
      rutaId?: string;
      formularioComponent?: string;
    };
    const ids = [
      ...(Array.isArray(meta.accionIds) ? meta.accionIds : []),
      ...(meta.accionId ? [meta.accionId] : []),
    ].map((id) => String(id).trim()).filter(Boolean);
    setAccionIds(normalizarIdsApi(Array.from(new Set(ids))));
    setRecursoRutaId(normalizarIdApiOpcional(meta.rutaId) || '');
    setRecursoFormulario(meta.formularioComponent ? String(meta.formularioComponent) : '');
  };


  const editarPolitica = (politica: PoliticaRuntime) => {
    setCreandoNueva(false);
    setPoliticaEditId(politicaId(politica));
    setCodigo(politica.codigo || '');
    setCaPoliticaId(politica.caPoliticaId || '');
    setTipo(politica.tipo || '');
    setEfecto(politica.efecto || '');
    const refs = referenciaDePolitica(politica);
    setDominio(politica.dominio || refs[0] || '');
    aplicarScopeDesdePolitica(politica);
    setReferencia(referenciaDePolitica(politica).join(', '));
    setApisDominiosIds(scopeApisDominiosIds(politica));
    cargarMetadataAccion(politica);
    cargarMetadataBypass(politica);
    setDecision(null);
    setCatalogosOpen(false);
    setFormOpen(true);
  };


  const toggleAccion = (id: string) => {
    const normalizado = normalizarIdApiOpcional(id);
    if (!normalizado) return;
    setAccionIds((prev) => (prev.includes(normalizado) ? prev.filter((a) => a !== normalizado) : [...prev, normalizado]));
  };


  const seleccionarRuta = (rutaId: string) => {
    if (!rutaId || rutaId === '__none__') {
      setRecursoRutaId('');
      setRecursoFormulario('');
      return;
    }
    const ruta = rutasCatalogo.find((r) => r.id === rutaId);
    setRecursoRutaId(rutaId);
    setRecursoFormulario(ruta?.component || '');
  };


  const aplicarReferenciaDesdeCatalogo = (value: string) => {
    agregarReferencia(value);
    setCatalogosOpen(false);
  };


  const simular = async () => {
    setSimulando(true);
    try {
      const referenciaLista = parseListaCsv(referencia);
      const dominioNorm = dominio.trim().toUpperCase() || referenciaLista[0] || '';
      const referenciaSim = dominioNorm || referenciaLista[0] || '';
      const usarReferencia = referenciaSim && !esPoliticaBypassLike(tipo, codigo);
      const simSa = scopeSaIds[0] || undefined;
      const simTg = scopeTgIds[0] || undefined;
      const simTc = scopeTcIds[0] || undefined;
      const simUsuario = scopeUsuarioIds[0] || undefined;
      const result = await simularPoliticaRuntime(
        usarReferencia
          ? {
              referencia: referenciaSim,
              dominio: dominioNorm || undefined,
              tipo: tipo || undefined,
              tenantSuperAdminId: simSa,
              tenantGlobalId: simTg,
              tenantCorporativoId: simTc,
              usuarioId: simUsuario,
            }
          : {
              caPoliticaId: normalizarIdApiOpcional(caPoliticaId),
              tipo,
              dominio: dominioNorm || undefined,
              tenantSuperAdminId: simSa,
              tenantGlobalId: simTg,
              tenantCorporativoId: simTc,
              usuarioId: simUsuario,
            },
      );
      setDecision(result);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo simular la política');
    } finally {
      setSimulando(false);
    }
  };


  const guardar = async () => {
    setGuardando(true);
    try {
      const codigoNormalizado = codigo.trim().toUpperCase();
      if (!normalizarIdApiOpcional(caPoliticaId)) throw new Error('Vincula un registro desde Parametrizar catalogo de bypass.');
      if (!tipo) throw new Error('Selecciona un tipo de política');
      if (!efecto) throw new Error('Selecciona un efecto');
      const dominioNorm = dominio.trim().toUpperCase();
      if (!dominioNorm) throw new Error('Selecciona una referencia del catálogo');
      const referenciaLista = [dominioNorm, ...parseListaCsv(referencia).filter((r) => r !== dominioNorm)];
      if (!apisDominiosIds.length) throw new Error('Selecciona al menos un dominio (apisdominios)');
      if (!scopeSaIds.length) {
        throw new Error('Parametriza al menos un tenant SuperAdmin en el alcance');
      }
      const scopeSaNorm = normalizarIdsApi(scopeSaIds);
      const scopeTgNorm = normalizarIdsApi(scopeTgIds);
      const scopeTcNorm = normalizarIdsApi(scopeTcIds);
      const scopeUsuariosNorm = normalizarIdsApi(scopeUsuarioIds);
      const apisDominiosNorm = normalizarIdsApi(apisDominiosIds);
      if (!scopeSaNorm.length) {
        throw new Error('Los IDs de tenant SA no son válidos. Recarga opciones y parametriza el alcance de nuevo.');
      }
      if (!apisDominiosNorm.length) {
        throw new Error('Los IDs de apisdominios no son válidos. Recarga opciones y selecciona de nuevo.');
      }
      const accionIdsNorm = normalizarIdsApi(accionIds);
      const rutaIdNorm = normalizarIdApiOpcional(recursoRutaId);
      const efectoItem = catalogoEfectosBD.find((i) => i.valor === efecto);
      const motorNorm = esPoliticaBypassLike(tipo, codigoNormalizado)
        ? (motorEvento.trim() || String((politicaSeleccionada?.condiciones?.metadata as { motorEvento?: string })?.motorEvento || '')).toUpperCase()
        : '';
      const motorItemSeleccionado = motorNorm
        ? bypassAlcancesOpciones.find((i) => (i.nombre || i.alcance) === motorNorm)
        : undefined;
      if (esPoliticaBypassLike(tipo, codigoNormalizado) && motorNorm && !motorItemSeleccionado) {
        throw new Error('El motor evento seleccionado no existe en el catalogo parametrizado');
      }
      const pipelineMotorSeleccionado = motorItemSeleccionado?.pipeline
        ? normalizarPipelineMotorEvento(motorItemSeleccionado.pipeline)
        : '';
      const selectsDinamicosIds = {
        tipoCatalogoId: resolverIdCatalogo(catalogoTiposBD, tipo),
        efectoCatalogoId: resolverIdCatalogo(catalogoEfectosBD, efecto),
        referenciaCatalogoId: resolverIdCatalogo(catalogoReferenciasBD, dominioNorm),
        motorEventoId: motorNorm
          ? normalizarIdApiOpcional(
            motorItemSeleccionado?.id,
          )
          : undefined,
        comportamientoCatalogoId: efectoItem?.comportamiento
          ? resolverIdCatalogo(
            catalogoComportamientosBD.map((c) => ({ id: c.id, valor: c.valor })),
            efectoItem.comportamiento,
          )
          : undefined,
        apisDominiosIds: apisDominiosNorm,
      };
      const saScope = scopeSaNorm[0];
      const tgScope = scopeTgNorm[0] || '';
      const tcScope = scopeTcNorm[0] || '';
      const usuarioScope = scopeUsuariosNorm[0] || '';
      const metaPrev = (creandoNueva ? {} : politicaSeleccionada?.condiciones?.metadata ?? {}) as Record<string, unknown>;
      const alcanceMeta = {
        tenantSuperAdminIds: scopeSaNorm,
        tenantGlobalIds: scopeTgNorm,
        tenantCorporativoIds: scopeTcNorm,
        usuarioIds: scopeUsuariosNorm,
        ...selectsDinamicosIds,
      };
      const condiciones: PoliticaRuntime['condiciones'] = {
        referencia: referenciaLista,
        bypassDominios: referenciaLista,
        roles: [],
      };
      if (tipo === TIPO_ACCION) {
        condiciones.metadata = sanitizarMetadata({
          ...metaPrev,
          ...alcanceMeta,
          accionIds: accionIdsNorm,
          rutaId: rutaIdNorm,
          formularioComponent: recursoFormulario.trim() || undefined,
        });
      } else if (esPoliticaBypassLike(tipo, codigoNormalizado)) {
        const alcanceDesdeCodigo = codigoNormalizado.startsWith('BYPASS_')
          ? codigoNormalizado.slice('BYPASS_'.length)
          : codigoNormalizado;
        const motor = motorNorm || alcanceDesdeCodigo;
        condiciones.metadata = sanitizarMetadata({
          ...metaPrev,
          ...alcanceMeta,
          alcance: motor,
          motorEvento: motor,
          pipeline: pipelineMotorSeleccionado || undefined,
          pipelineLabel: pipelineMotorSeleccionado ? etiquetaPipeline(pipelineMotorSeleccionado) : undefined,
        });
      } else {
        condiciones.metadata = sanitizarMetadata({ ...metaPrev, ...alcanceMeta });
      }
      const payload = {
        caPoliticaId: normalizarIdApiOpcional(caPoliticaId),
        codigo: codigoNormalizado,
        tipo,
        efecto,
        dominio: dominioNorm,
        condiciones,
        scope: {
          tipo: resolverScopeTipo(scopeUsuariosNorm, scopeTcNorm, scopeTgNorm),
          tenantSuperAdmin: saScope,
          tenantGlobal: tgScope || undefined,
          tenantCorporativo: tcScope || undefined,
          usuarioId: usuarioScope || undefined,
          apisDominiosIds: apisDominiosNorm,
          apisDominios: apisDominiosNorm[0] || undefined,
        },
      };
      const esCreacion = creandoNueva || !politicaEditId;
      if (esCreacion) {
        await actualizarPoliticaRuntime(codigoNormalizado, { ...payload, crearNueva: true });
      } else {
        await actualizarPoliticaRuntimePorId(politicaEditId, payload);
      }
      toast.success(esCreacion ? 'Política runtime creada' : 'Política runtime actualizada');
      setCreandoNueva(false);
      setFormOpen(false);
      await cargar();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar la política');
    } finally {
      setGuardando(false);
    }
  };


  const eliminar = async (politica: PoliticaRuntime) => {
    const id = politicaId(politica);
    if (!id) return;
    setGuardando(true);
    try {
      await eliminarPoliticaRuntime(id);
      toast.success('Política runtime eliminada');
      if (politicaEditId === id) iniciarNuevaPolitica();
      await cargar();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar la política');
    } finally {
      setGuardando(false);
    }
  };


  const iniciarNuevoItem = (categoria: PoliticaRuntimeCatalogoCategoria, valorInicial = '') => {
    setItemDraft({
      ...draftVacio(categoria),
      valor: valorInicial.trim().toUpperCase(),
      ...(categoria !== 'COMPORTAMIENTO' && categoria !== 'SEMANTICA_MOTOR' ? {
        orden: siguienteOrdenCatalogo(
          categoria,
          catalogoTiposBD,
          catalogoEfectosBD,
          catalogoReferenciasBD,
          catalogoComportamientosBD,
        ),
      } : {}),
      activo: true,
    });
    setCatalogoTipoEfectoTab(tabDeCategoria(categoria));
    setCatalogoTipoEfectoOpen(true);
  };


  const editarItem = (
    categoria: PoliticaRuntimeCatalogoCategoria,
    item: PoliticaRuntimeCatalogoItem | PoliticaRuntimeComportamientoCatalogoItem,
  ) => {
    const compItem = categoria === 'COMPORTAMIENTO'
      ? (item as PoliticaRuntimeComportamientoCatalogoItem)
      : null;
    const motorResuelto = compItem ? resolverMotorSemanticaComportamientoUi(compItem) : null;
    setItemDraft({
      categoria,
      valor: 'nombre' in item ? item.nombre : item.valor,
      label: 'etiqueta' in item ? item.etiqueta : (item.label || ''),
      descripcion: 'descripcion' in item ? (item.descripcion || '') : '',
      pagoMembresiaOpcional: 'pagoMembresiaOpcional' in item && item.pagoMembresiaOpcional === true,
      ...('comportamiento' in item && item.comportamiento ? { comportamiento: item.comportamiento } : {}),
      ...(motorResuelto ? { motorSemantica: motorResuelto } : {}),
      ...('orden' in item && item.orden != null ? { orden: item.orden } : {}),
      ...(item.activo != null ? { activo: item.activo } : {}),
      esNuevo: false,
    });
    setCatalogoTipoEfectoTab(tabDeCategoria(categoria));
    setCatalogoTipoEfectoOpen(true);
  };


  const metaCatalogoTab = (): {
    categoria: PoliticaRuntimeCatalogoCategoria;
    items: PoliticaRuntimeCatalogoItem[] | PoliticaRuntimeComportamientoCatalogoItem[];
    label: string;
  } | null => {
    if (catalogoTipoEfectoTab === 'CODIGO') {
      return { categoria: 'CODIGO', items: opcionesRuntime?.catalogoCodigos ?? [], label: 'c?digo' };
    }
    if (catalogoTipoEfectoTab === 'TIPOS') {
      return { categoria: 'TIPO', items: catalogoTiposBD, label: 'tipo' };
    }
    if (catalogoTipoEfectoTab === 'EFECTOS') {
      return { categoria: 'EFECTO', items: catalogoEfectosBD, label: 'efecto' };
    }
    if (catalogoTipoEfectoTab === 'REFERENCIA') {
      return { categoria: 'REFERENCIA', items: catalogoReferenciasBD, label: 'referencia' };
    }
    if (catalogoTipoEfectoTab === 'COMPORTAMIENTO') {
      return { categoria: 'COMPORTAMIENTO', items: catalogoComportamientosBD, label: 'comportamiento' };
    }
    if (catalogoTipoEfectoTab === 'SEMANTICA_MOTOR') {
      return { categoria: 'SEMANTICA_MOTOR', items: catalogoSemanticasBD, label: 'semántica' };
    }
    return null;
  };


  const guardarItem = async () => {
    if (!itemDraft) return;
    const nombreNormalizado = itemDraft.valor.trim().toUpperCase();
    if (!nombreNormalizado) {
      toast.error(itemDraft.categoria === 'COMPORTAMIENTO' ? 'El nombre es obligatorio' : 'El valor es obligatorio');
      return;
    }
    setGuardandoItem(true);
    try {
      if (itemDraft.categoria === 'COMPORTAMIENTO') {
        const etiqueta = itemDraft.label.trim();
        if (!etiqueta) {
          toast.error('La etiqueta es obligatoria');
          return;
        }
        const motorInferido =
          itemDraft.motorSemantica?.trim().toUpperCase()
          || inferirMotorSemanticaComportamiento(nombreNormalizado, etiqueta)
          || '';
        await guardarPoliticaRuntimeCatalogoItem({
          categoria: 'COMPORTAMIENTO',
          nombre: nombreNormalizado,
          etiqueta,
          ...(motorInferido ? { motorSemantica: motorInferido } : {}),
        });
        toast.success(itemDraft.esNuevo ? 'Comportamiento guardado' : 'Comportamiento actualizado');
        setItemDraft(null);
        await recargarOpcionesCatalogo();
        return;
      }

      const payload: GuardarCatalogoItemPayload = {
        categoria: itemDraft.categoria,
        valor: nombreNormalizado,
      };
      if (itemDraft.categoria === 'CODIGO') payload.pagoMembresiaOpcional = itemDraft.pagoMembresiaOpcional === true;
      if (itemDraft.label.trim()) payload.label = itemDraft.label.trim();
      if (itemDraft.descripcion.trim()) payload.descripcion = itemDraft.descripcion.trim();
      if (itemDraft.esNuevo) {
        if (itemDraft.orden != null && !Number.isNaN(itemDraft.orden) && itemDraft.orden > 0) {
          payload.orden = itemDraft.orden;
        }
      } else if (itemDraft.orden != null && !Number.isNaN(itemDraft.orden)) {
        payload.orden = itemDraft.orden;
      }
      if (itemDraft.activo != null) payload.activo = itemDraft.activo;
      if (itemDraft.categoria === 'EFECTO') {
        if (!itemDraft.comportamiento) {
          toast.error('Selecciona el comportamiento del efecto');
          return;
        }
        payload.comportamiento = itemDraft.comportamiento;
      }
      await guardarPoliticaRuntimeCatalogoItem(payload);
      toast.success(itemDraft.esNuevo ? 'Ítem de catálogo guardado' : 'Ítem de catálogo actualizado');
      setItemDraft(null);
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el registro');
    } finally {
      setGuardandoItem(false);
    }
  };


  const eliminarItem = async (categoria: PoliticaRuntimeCatalogoCategoria, valor: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaRuntimeCatalogoItem(categoria, valor);
      toast.success('Registro eliminado');
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el registro');
    } finally {
      setGuardandoItem(false);
    }
  };


  const iniciarNuevoMotorEvento = () => {
    setMotorEventoDraft({
      nombre: '',
      etiqueta: '',
      pipeline: pipelineOpciones[0]?.nombre || '',
      esNuevo: true,
    });
    setItemDraft(null);
    setCatalogoTipoEfectoTab('MOTOR_EVENTO');
    setCatalogoTipoEfectoOpen(true);
  };


  const editarMotorEvento = (item: PoliticaRuntimeBypassAlcanceOpcion) => {
    setMotorEventoDraft({
      nombre: item.nombre || item.alcance,
      etiqueta: item.etiqueta || item.label,
      pipeline: normalizarPipelineMotorEvento(item.pipeline),
      esNuevo: false,
    });
    setItemDraft(null);
    setCatalogoTipoEfectoTab('MOTOR_EVENTO');
    setCatalogoTipoEfectoOpen(true);
  };


  const iniciarNuevoPipeline = () => {
    setPipelineDraft({ nombre: '', label: '', referencia: '', descripcion: '', esNuevo: true });
  };


  const iniciarEditarPipeline = (item: PoliticaBypassPipelineItem) => {
    setPipelineDraft({
      nombre: item.nombre,
      label: item.label,
      referencia: item.referencia || '',
      descripcion: item.descripcion || '',
      esNuevo: false,
    });
  };


  const eliminarPipelineItem = async (nombre: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaBypassPipeline(nombre);
      toast.success('Pipeline eliminado');
      await Promise.all([recargarOpcionesCatalogo(), cargarCatalogoPipeline()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el pipeline');
    } finally {
      setGuardandoItem(false);
    }
  };


  const seleccionarReferenciaPipeline = (referenciaValor: string) => {
    if (!pipelineDraft) return;
    const valor = referenciaValor.trim().toUpperCase();
    const item = catalogoReferenciasBD.find((ref) => ref.valor === valor);
    setPipelineDraft({
      ...pipelineDraft,
      referencia: valor,
      label: item?.label || valor,
      descripcion: pipelineDraft.descripcion || item?.descripcion || '',
    });
  };


  const guardarPipelineItem = async () => {
    if (!pipelineDraft) return;
    const nombre = pipelineDraft.nombre.trim().toUpperCase();
    const label = pipelineDraft.label.trim();
    if (!nombre) { toast.error('El nombre del pipeline es obligatorio'); return; }
    if (!label) { toast.error('La etiqueta del pipeline es obligatoria'); return; }
    setGuardandoItem(true);
    try {
      const payload = {
        nombre,
        label,
        referencia: pipelineDraft.referencia.trim().toUpperCase() || undefined,
        descripcion: pipelineDraft.descripcion.trim() || undefined,
      };
      const pipeline = pipelineDraft.esNuevo
        ? await guardarPoliticaBypassPipeline(payload)
        : await actualizarPoliticaBypassPipeline(nombre, payload);
      toast.success(pipelineDraft.esNuevo ? 'Pipeline creado' : 'Pipeline actualizado');
      setPipelineDraft(null);
      if (pipelineDraft.esNuevo) {
        setMotorEventoDraft((draft) => draft ? { ...draft, pipeline: pipeline.nombre } : draft);
      }
      await Promise.all([recargarOpcionesCatalogo(), cargarCatalogoPipeline()]);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el pipeline');
    } finally {
      setGuardandoItem(false);
    }
  };


  const guardarMotorEventoItem = async () => {
    if (!motorEventoDraft) return;
    const nombre = motorEventoDraft.nombre.trim().toUpperCase();
    const etiqueta = motorEventoDraft.etiqueta.trim();
    if (!nombre) {
      toast.error('El nombre es obligatorio');
      return;
    }
    if (!etiqueta) {
      toast.error('La etiqueta es obligatoria');
      return;
    }
    setGuardandoItem(true);
    try {
      await guardarPoliticaBypassMotorEvento({
        nombre,
        etiqueta,
        pipeline: motorEventoDraft.pipeline,
      });
      toast.success(motorEventoDraft.esNuevo ? 'Motor evento guardado' : 'Motor evento actualizado');
      setMotorEventoDraft(null);
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };


  const eliminarMotorEventoItem = async (nombre: string) => {
    setGuardandoItem(true);
    try {
      await eliminarPoliticaBypassMotorEvento(nombre);
      toast.success('Motor evento eliminado');
      await recargarOpcionesCatalogo();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };


  // ─── CRUD Motor Eventos Sg (colección catalogomotoreventos) ────────────────
  const iniciarNuevoMotorEventoSg = () => {
    setMotorEventoSgDraft({ codigo: '', label: '', descripcion: '', pipeline: '', semantica: 'NEUTRO', activo: true, esNuevo: true });
    setCatalogoTipoEfectoTab('PIPELINES');
    setCatalogoTipoEfectoOpen(true);
  };


  const editarMotorEventoSg = (item: CatalogoMotorEventoSgItem) => {
    setMotorEventoSgDraft({
      codigo: item.codigo,
      label: item.label,
      descripcion: item.descripcion,
      pipeline: item.pipeline ?? '',
      semantica: item.semantica ?? 'NEUTRO',
      activo: item.activo,
      esNuevo: false,
    });
  };


  const guardarMotorEventoSgItem = async () => {
    if (!motorEventoSgDraft) return;
    const codigo = motorEventoSgDraft.codigo.trim().toUpperCase();
    if (!codigo) { toast.error('El código es obligatorio'); return; }
    setGuardandoItem(true);
    try {
      if (motorEventoSgDraft.esNuevo) {
        await guardarCatalogoMotorEventoSg({ ...motorEventoSgDraft, codigo });
      } else {
        const { esNuevo: _, codigo: _c, ...rest } = motorEventoSgDraft;
        await actualizarCatalogoMotorEventoSg(codigo, rest);
      }
      toast.success(motorEventoSgDraft.esNuevo ? 'Motor evento guardado' : 'Motor evento actualizado');
      setMotorEventoSgDraft(null);
      await cargarMotorEventosSg();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };


  const eliminarMotorEventoSgItem = async (codigo: string) => {
    setGuardandoItem(true);
    try {
      await eliminarCatalogoMotorEventoSg(codigo);
      toast.success('Motor evento eliminado');
      await cargarMotorEventosSg();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'No se pudo eliminar el motor evento');
    } finally {
      setGuardandoItem(false);
    }
  };


  const SEMANTICAS = ['PERMITE', 'BLOQUEA', 'BYPASS', 'NEUTRO', 'REQUIERE_TECHO'] as const;

  return {
    cargar,
    cargarCatalogoPipeline,
    politicasAgrupadas,
    creandoPorCambioCodigo,
    catalogoTiposBD,
    catalogoEfectosBD,
    catalogoReferenciasBD,
    catalogoComportamientosBD,
    motorSemanticasOpciones,
    tenantsScope,
    tenantGlobalesFiltradosDraft,
    tenantCorporativosFiltradosDraft,
    usuariosFiltradosScopeDraft,
    scopeResumenSa,
    scopeResumenTg,
    scopeResumenTc,
    scopeResumenUsuarios,
    apisDominiosCatalogo,
    apisDominiosSeleccionados,
    bypassDominiosSeleccionados,
    referenciaOptions,
    bypassAlcancesOpciones,
    pipelineOpciones,
    normalizarPipelineMotorEvento,
    etiquetaPipeline,
    motorEventosPorPipeline,
    motorEventoPlaceholder,
    etiquetaMotorEvento,
    seleccionarMotorEvento,
    refrescarOpcionesScope,
    abrirScopeParam,
    toggleScopeDraft,
    marcarTodosScopeDraft,
    limpiarScopeDraft,
    aplicarScopeParam,
    abrirCatalogoTipoEfecto,
    rutasCatalogo,
    accionesCatalogo,
    rutaSeleccionada,
    rutasFiltradas,
    accionesVisibles,
    onReferenciaChange,
    toggleApisDominio,
    marcarTodosApisDominios,
    limpiarApisDominios,
    aplicarApisDominioDesdeCatalogo,
    iniciarNuevaPolitica,
    editarPolitica,
    toggleAccion,
    seleccionarRuta,
    aplicarReferenciaDesdeCatalogo,
    simular,
    guardar,
    eliminar,
    iniciarNuevoItem,
    editarItem,
    metaCatalogoTab,
    guardarItem,
    eliminarItem,
    iniciarNuevoMotorEvento,
    editarMotorEvento,
    iniciarNuevoPipeline,
    iniciarEditarPipeline,
    eliminarPipelineItem,
    seleccionarReferenciaPipeline,
    guardarPipelineItem,
    guardarMotorEventoItem,
    eliminarMotorEventoItem,
    iniciarNuevoMotorEventoSg,
    editarMotorEventoSg,
    guardarMotorEventoSgItem,
    eliminarMotorEventoSgItem,
    SEMANTICAS,
    politicas,
    opcionesRuntime,
    loading,
    simulando,
    guardando,
    codigo,
    setCodigo,
    setCaPoliticaId,
    tipo,
    setTipo,
    efecto,
    setEfecto,
    dominio,
    scopeSaIds,
    scopeTgIds,
    scopeTcIds,
    scopeUsuarioIds,
    scopeParamOpen,
    setScopeParamOpen,
    scopeRefreshing,
    scopeDraftSa,
    setScopeDraftSa,
    scopeDraftTg,
    setScopeDraftTg,
    scopeDraftTc,
    setScopeDraftTc,
    scopeDraftUsuarios,
    setScopeDraftUsuarios,
    catalogoTipoEfectoOpen,
    setCatalogoTipoEfectoOpen,
    catalogoTipoEfectoTab,
    setCatalogoTipoEfectoTab,
    catalogoMotorEventosSg,
    catalogoPipelineItems,
    motorEventoSgDraft,
    setMotorEventoSgDraft,
    referencia,
    motorEvento,
    apisDominiosIds,
    accionIds,
    recursoRutaId,
    recursoFormulario,
    setRecursoFormulario,
    filtroRuta,
    setFiltroRuta,
    filtroAccion,
    setFiltroAccion,
    decision,
    catalogosOpen,
    setCatalogosOpen,
    formOpen,
    setFormOpen,
    creandoNueva,
    setCreandoNueva,
    catalogoActivo,
    setCatalogoActivo,
    politicaEditId,
    itemDraft,
    setItemDraft,
    motorEventoDraft,
    setMotorEventoDraft,
    pipelineDraft,
    setPipelineDraft,
    guardandoItem,
  };
}

/** Forma del estado y acciones que devuelve `usePoliticasRuntimePanel` (la usan los componentes de sección). */
export type PoliticasRuntimePanelEstado = ReturnType<typeof usePoliticasRuntimePanel>;
