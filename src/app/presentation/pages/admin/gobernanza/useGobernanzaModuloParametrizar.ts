import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getGobernanzaModuloCatalogoLocal } from './gobernanzaModulosCatalog';
import {
  buildAccionesSeleccionDesdeModuloConfig,
  buildAccionesSeleccionInicial,
} from './gobernanzaModuloSeedPayload';
import type {
  GobernanzaFormularioDetalleApi,
  GobernanzaModuloConfigApi,
  GobernanzaModuloTipoApi,
} from './gobernanzaModuloApiTypes';
import {
  fetchGobernanzaAccionesCatalogo,
  fetchGobernanzaModuloConfigs,
  fetchGobernanzaModuloFormularioDetalle,
  fetchGobernanzaModuloMenu,
  fetchGobernanzaModuloTipos,
} from './gobernanzaModuloService';
import {
  accionesCatalogDesdeAccionesApi,
  accionesCatalogDesdeConfig,
  buildAccionesCatalogoDinamico,
  buildAccionesOpciones,
  buildAccionesPublicablesParametrizar,
  buildTiposModuloOpciones,
  filtrarAccionesPorTipo,
  filtrarAccionesPorContextoOperativo,
  resolverConfigPorRuta,
  type GobernanzaAccionCatalogItem,
} from './gobernanzaModuloParametrizarOpciones';
import {
  normalizarGobernanzaMenuPath,
  normalizarGobernanzaRutaId,
  normalizarGobernanzaTipoId,
} from './gobernanzaActionIds';
import { useGobernanzaModuloRutasOpciones } from './useGobernanzaModuloRutasOpciones';
import {
  canonicalGobernanzaTipoSection,
  esSectionSlugValido,
  resolverTipoSectionFiltroInicial,
  sectionDesdeComponente,
} from './gobernanzaModuloTipoDefaults';
import {
  componenteDelFormulario,
  elegirConfigPrincipal,
  publicadasDesdeConfig,
  rutaIdDesdeConfig,
  rutaIdDesdePath,
} from './moduloParametrizar/reglasModuloParametrizar';
import { useGuardadoModuloParametrizar } from './moduloParametrizar/useGuardadoModuloParametrizar';
import { CONFIG_NUEVO, useSeleccionConfigModuloParametrizar } from './moduloParametrizar/useSeleccionConfigModuloParametrizar';
import { useVistaPreviaModuloParametrizar } from './moduloParametrizar/useVistaPreviaModuloParametrizar';

export type UseGobernanzaModuloParametrizarOptions = {
  moduloSlug: string;
  open: boolean;
  /** Path SPA actual: preselecciona ruta y config al abrir el modal. */
  menuPathInicial?: string | null;
  onMenuRefresh?: () => void | Promise<void>;
  onSaved?: () => void;
};

/**
 * Estado y ciclo de carga del modal «parametrizar módulo». Las reglas, la selección de configuración,
 * los datos derivados y el guardado viven en `moduloParametrizar/`.
 */
export function useGobernanzaModuloParametrizar({
  moduloSlug,
  open,
  menuPathInicial = null,
  onMenuRefresh,
  onSaved,
}: UseGobernanzaModuloParametrizarOptions) {
  const catalogoLocal = getGobernanzaModuloCatalogoLocal(moduloSlug);
  const sectionKey = catalogoLocal?.section ?? moduloSlug;
  const menuPathInicialNorm = normalizarGobernanzaMenuPath(menuPathInicial);

  const [label, setLabel] = useState(catalogoLocal?.label ?? moduloSlug);
  const [description, setDescription] = useState(catalogoLocal?.description ?? '');
  const [rutaId, setRutaIdState] = useState('');
  const [tipoId, setTipoId] = useState('');
  const [tipoSectionFiltro, setTipoSectionFiltro] = useState('permisos');
  const [moduloTipos, setModuloTipos] = useState<GobernanzaModuloTipoApi[]>([]);
  const [tiposLoading, setTiposLoading] = useState(false);
  const [configSlug, setConfigSlug] = useState('');
  const [moduloConfigs, setModuloConfigs] = useState<GobernanzaModuloConfigApi[]>([]);
  const [accionesPublicadas, setAccionesPublicadas] = useState<Array<{ id: string; method: string }>>([]);
  const [formularioDetalle, setFormularioDetalle] = useState<GobernanzaFormularioDetalleApi | null>(null);
  const [formularioError, setFormularioError] = useState<string | null>(null);
  const [cargandoFormulario, setCargandoFormulario] = useState(false);
  const [cargandoAccionesModulo, setCargandoAccionesModulo] = useState(false);
  const [accionesCatalogoParam, setAccionesCatalogoParam] = useState<GobernanzaAccionCatalogItem[]>([]);
  const [cargandoAccionesCatalogo, setCargandoAccionesCatalogo] = useState(false);
  const [accionesSeleccionadas, setAccionesSeleccionadas] = useState<Record<string, boolean>>({});
  const [configCargada, setConfigCargada] = useState(false);
  const [esModoNuevo, setEsModoNuevo] = useState(false);

  const modalInicializadoRef = useRef(false);
  const usuarioEligioNuevoRef = useRef(false);
  const accionesSeleccionInicializadaRef = useRef(false);

  const accionesCatalogo = useMemo(
    () => buildAccionesCatalogoDinamico(moduloConfigs, accionesCatalogoParam),
    [moduloConfigs, accionesCatalogoParam]
  );

  const {
    rutas,
    sugerida,
    ayuda,
    loading: rutasLoading,
    refresh: refreshRutas,
  } = useGobernanzaModuloRutasOpciones(moduloSlug, open);

  const rutasRef = useRef(rutas);
  useEffect(() => {
    rutasRef.current = rutas;
  }, [rutas]);

  const tipoSeleccionado = useMemo(() => {
    const tid = normalizarGobernanzaTipoId(tipoId);
    return moduloTipos.find((t) => normalizarGobernanzaTipoId(t.id) === tid) ?? null;
  }, [moduloTipos, tipoId]);

  const rutaSeleccionada = useMemo(() => {
    const rid = normalizarGobernanzaRutaId(rutaId);
    return rutas.find((r) => normalizarGobernanzaRutaId(r.id) === rid || r.id === rutaId) ?? null;
  }, [rutas, rutaId]);

  const tiposOpciones = useMemo(() => buildTiposModuloOpciones(moduloTipos), [moduloTipos]);

  const setRutaId = useCallback((nextId: string) => {
    setRutaIdState(nextId);
  }, []);

  const configPorRuta = useMemo(
    () =>
      resolverConfigPorRuta(
        moduloConfigs,
        rutaId,
        rutaSeleccionada?.path || formularioDetalle?.path
      ),
    [moduloConfigs, rutaId, rutaSeleccionada?.path, formularioDetalle?.path]
  );

  const configSeleccionada = useMemo(
    () =>
      (configSlug ? moduloConfigs.find((c) => c.slug === configSlug) : null) ??
      configPorRuta ??
      null,
    [moduloConfigs, configSlug, configPorRuta]
  );

  const componenteActivo = useMemo(
    () => componenteDelFormulario(rutaSeleccionada, formularioDetalle, configSeleccionada, tipoSeleccionado),
    [tipoSeleccionado, configSeleccionada, formularioDetalle, rutaSeleccionada]
  );

  const accionesCatalogoFiltrado = useMemo(
    () => filtrarAccionesPorTipo(accionesCatalogo, tipoSeleccionado, componenteActivo),
    [accionesCatalogo, tipoSeleccionado, componenteActivo]
  );

  const accionesOpciones = useMemo(
    () => buildAccionesOpciones(accionesCatalogoFiltrado),
    [accionesCatalogoFiltrado]
  );

  const accionesPublicables = useMemo(
    () =>
      buildAccionesPublicablesParametrizar(accionesCatalogoParam, moduloConfigs, configPorRuta),
    [accionesCatalogoParam, moduloConfigs, configPorRuta]
  );

  const accionesIdsSeleccionados = useMemo(
    () => Object.entries(accionesSeleccionadas).filter(([, v]) => v).map(([k]) => k),
    [accionesSeleccionadas]
  );

  const resolverRutaIdDesdePath = useCallback(
    (menuPath: string): string => rutaIdDesdePath(rutasRef.current, menuPath),
    []
  );

  const resolverRutaIdDesdeConfig = useCallback(
    (cfg: GobernanzaModuloConfigApi): string => rutaIdDesdeConfig(rutasRef.current, cfg),
    []
  );

  const resolverTipoIdDesdeConfig = useCallback(
    (cfg: GobernanzaModuloConfigApi): string => {
      const directo = normalizarGobernanzaTipoId(cfg.tipoId);
      if (directo) return directo;
      const codigo = String(cfg.tipoCodigo || '').trim().toLowerCase();
      if (!codigo) return '';
      return moduloTipos.find((t) => t.codigo === codigo)?.id ?? '';
    },
    [moduloTipos]
  );

  const aplicarDesdeConfig = useCallback(
    (cfg: GobernanzaModuloConfigApi, opts?: { actualizarSlug?: boolean }) => {
      setEsModoNuevo(false);
      if (opts?.actualizarSlug !== false) setConfigSlug(cfg.slug);
      if (cfg.label?.trim() || (cfg as { nombre?: string }).nombre?.trim()) {
        setLabel(String(cfg.label || (cfg as { nombre?: string }).nombre || '').trim());
      }
      if (cfg.description?.trim()) setDescription(cfg.description.trim());

      const tid = resolverTipoIdDesdeConfig(cfg);
      if (tid) setTipoId(tid);

      const rid = resolverRutaIdDesdeConfig(cfg);
      if (rid) setRutaId(rid);

      const publicadas = publicadasDesdeConfig(cfg);
      setAccionesPublicadas(publicadas.filter((a) => a.id));

      const ids = publicadas.map((a) => a.id).filter(Boolean);
      if (ids.length) {
        setAccionesSeleccionadas(Object.fromEntries(ids.map((id) => [id, true])));
      } else {
        const catalog = accionesCatalogDesdeConfig(cfg);
        if (catalog.length) {
          setAccionesSeleccionadas(Object.fromEntries(catalog.map((a) => [a.accionId, true])));
        }
      }
    },
    [resolverRutaIdDesdeConfig, resolverTipoIdDesdeConfig, setRutaId]
  );

  const cargarFormularioDetalle = useCallback(async (selectedRutaId: string) => {
    if (!selectedRutaId) {
      setFormularioDetalle(null);
      setFormularioError(null);
      return;
    }
    setCargandoFormulario(true);
    setFormularioError(null);
    try {
      const detalle = await fetchGobernanzaModuloFormularioDetalle(selectedRutaId);
      if (!detalle?.component && !tipoSeleccionado?.formularioComponent) {
        throw new Error('El formulario no tiene componente asignado en rutaseguridads ni en el tipo.');
      }
      setFormularioDetalle(detalle ?? null);
    } catch (err: unknown) {
      setFormularioDetalle(null);
      setFormularioError(err instanceof Error ? err.message : 'No se pudo cargar el formulario');
    } finally {
      setCargandoFormulario(false);
    }
  }, [tipoSeleccionado]);

  const cargarAccionesCatalogo = useCallback(async () => {
    setCargandoAccionesCatalogo(true);
    try {
      const rows = await fetchGobernanzaAccionesCatalogo();
      setAccionesCatalogoParam(accionesCatalogDesdeAccionesApi(rows));
    } catch {
      setAccionesCatalogoParam([]);
    } finally {
      setCargandoAccionesCatalogo(false);
    }
  }, []);

  const cargarConfigExistente = useCallback(
    async (opts?: { aplicarPrincipal?: boolean }) => {
      setCargandoAccionesModulo(true);
      try {
        const [menuRes, configsRes] = await Promise.all([
          fetchGobernanzaModuloMenu(moduloSlug),
          fetchGobernanzaModuloConfigs(moduloSlug).catch(() => ({
            ok: true,
            configs: [] as GobernanzaModuloConfigApi[],
          })),
        ]);

        const configs = Array.isArray(configsRes.configs) ? configsRes.configs : [];
        setModuloConfigs(configs);

        const debeAplicar = opts?.aplicarPrincipal !== false && !usuarioEligioNuevoRef.current;
        if (!debeAplicar) return;

        const modulo = menuRes.modulo;
        const configPrincipal = elegirConfigPrincipal(configs, modulo, menuPathInicialNorm, moduloSlug);

        if (configPrincipal) {
          aplicarDesdeConfig(configPrincipal);
        } else if (!menuPathInicialNorm) {
          setConfigSlug('');
          if (modulo?.label?.trim()) setLabel(modulo.label.trim());

          if (modulo?.description?.trim()) setDescription(modulo.description.trim());

          const catalogoBd = modulo?.accionesCatalog ?? [];
          setAccionesPublicadas(
            (catalogoBd.length ? catalogoBd : menuRes.acciones ?? [])
              .map((a) => ({
                id: String((a as { id?: string }).id || ''),
                method: String((a as { method?: string }).method || '').toUpperCase(),
              }))
              .filter((a) => a.id)
          );

          const rutaPersistida =
            modulo?.rutaId ||
            modulo?.formularioId ||
            '';
          if (rutaPersistida) setRutaId(String(rutaPersistida));
        } else {
          setConfigSlug('');
          setAccionesPublicadas([]);
          accionesSeleccionInicializadaRef.current = false;
        }
      } catch {
        setModuloConfigs([]);
        setAccionesPublicadas([]);
      } finally {
        setCargandoAccionesModulo(false);
        setConfigCargada(true);
      }
    },
    [moduloSlug, aplicarDesdeConfig, setRutaId, menuPathInicialNorm]
  );

  useEffect(() => {
    if (!open) {
      modalInicializadoRef.current = false;
      usuarioEligioNuevoRef.current = false;
      accionesSeleccionInicializadaRef.current = false;
      setConfigCargada(false);
      setEsModoNuevo(false);
      setTipoId('');
      setAccionesCatalogoParam([]);
      return;
    }
    if (modalInicializadoRef.current) return;
    modalInicializadoRef.current = true;
    void refreshRutas();
    void cargarAccionesCatalogo();
    void cargarConfigExistente({ aplicarPrincipal: true });
  }, [open, refreshRutas, cargarAccionesCatalogo, cargarConfigExistente]);

  useEffect(() => {
    if (!open || !rutaId) {
      setFormularioDetalle(null);
      if (!tipoSeleccionado?.formularioComponent) setFormularioError(null);
      return;
    }
    void cargarFormularioDetalle(rutaId);
  }, [open, rutaId, cargarFormularioDetalle, tipoSeleccionado]);

  const refrescarTipos = useCallback((sectionOverride?: string) => {
    const sec = canonicalGobernanzaTipoSection(sectionOverride || tipoSectionFiltro);
    if (!sec) return Promise.resolve();
    setTiposLoading(true);
    return fetchGobernanzaModuloTipos(sec)
      .then((res) => setModuloTipos(Array.isArray(res.tipos) ? res.tipos : []))
      .catch(() => setModuloTipos([]))
      .finally(() => setTiposLoading(false));
  }, [tipoSectionFiltro]);

  const seleccionarTipoSectionFiltro = useCallback((section: string) => {
    const sec = canonicalGobernanzaTipoSection(section);
    if (!esSectionSlugValido(sec)) return;
    setTipoSectionFiltro(sec);
    setTipoId('');
  }, []);

  useEffect(() => {
    if (!open) return;
    const fromComp = sectionDesdeComponente(rutaSeleccionada?.component);
    if (fromComp) {
      setTipoSectionFiltro(fromComp);
      return;
    }
    setTipoSectionFiltro(
      canonicalGobernanzaTipoSection(
        resolverTipoSectionFiltroInicial(null, sectionKey, moduloSlug)
      )
    );
  }, [open, rutaSeleccionada?.component, sectionKey, moduloSlug]);

  useEffect(() => {
    if (!open) return;
    void refrescarTipos();
  }, [open, tipoSectionFiltro, refrescarTipos]);

  useEffect(() => {
    if (!open || !configCargada || tipoId || moduloTipos.length !== 1) return;
    setTipoId(moduloTipos[0].id);
  }, [open, configCargada, tipoId, moduloTipos]);

  useEffect(() => {
    if (!open || !configCargada || !rutas.length) return;

    if (menuPathInicialNorm) {
      const rid = resolverRutaIdDesdePath(menuPathInicialNorm);
      if (rid) {
        setRutaId(rid);
        return;
      }
    }

    if (rutaId) return;
    if (sugerida?.id) {
      setRutaId(sugerida.id);
      return;
    }
    const vinculada = rutas.find((r) => r.vinculadoSlug === moduloSlug);
    if (vinculada?.id) setRutaId(vinculada.id);
    else if (rutas[0]?.id) setRutaId(rutas[0].id);
  }, [
    open,
    rutaId,
    configCargada,
    menuPathInicialNorm,
    sugerida,
    rutas,
    moduloSlug,
    setRutaId,
    resolverRutaIdDesdePath,
  ]);

  useEffect(() => {
    if (!open || !rutaSeleccionada?.name?.trim()) return;
    const nombreRuta = rutaSeleccionada.name.trim();
    setLabel((prev) => {
      const p = prev.trim();
      if (!p || p === catalogoLocal?.label) return nombreRuta;
      return prev;
    });
  }, [open, rutaSeleccionada?.name, catalogoLocal?.label]);

  useEffect(() => {
    if (!open || !configCargada || !rutaId) return;
    const cfg = resolverConfigPorRuta(
      moduloConfigs,
      rutaId,
      rutaSeleccionada?.path || formularioDetalle?.path
    );
    if (!cfg) {
      setAccionesPublicadas([]);
      accionesSeleccionInicializadaRef.current = false;
      return;
    }

    setConfigSlug(cfg.slug);
    if (cfg.label?.trim() || cfg.nombre?.trim()) setLabel(String(cfg.label || cfg.nombre || '').trim());
    if (cfg.description?.trim()) setDescription(cfg.description.trim());

    const tid = resolverTipoIdDesdeConfig(cfg);
    if (tid) setTipoId(tid);

    const publicadas = publicadasDesdeConfig(cfg);
    setAccionesPublicadas(publicadas.filter((a) => a.id));
    accionesSeleccionInicializadaRef.current = false;
  }, [
    open,
    configCargada,
    rutaId,
    rutaSeleccionada?.path,
    formularioDetalle?.path,
    moduloConfigs,
    resolverTipoIdDesdeConfig,
  ]);

  useEffect(() => {
    if (!open || !configCargada || accionesSeleccionInicializadaRef.current) return;
    if (!accionesPublicables.length) return;
    accionesSeleccionInicializadaRef.current = true;

    if (accionesPublicadas.length) {
      setAccionesSeleccionadas(
        buildAccionesSeleccionInicial(
          accionesPublicables.map((a) => ({ accionId: a.accionId, method: a.method })),
          accionesPublicadas
        )
      );
      return;
    }

    const sugeridasTipo = filtrarAccionesPorContextoOperativo(
      filtrarAccionesPorTipo(accionesPublicables, tipoSeleccionado, componenteActivo),
      {
        label: label.trim() || rutaSeleccionada?.name?.trim() || '',
        path: rutaSeleccionada?.path || formularioDetalle?.path || menuPathInicialNorm || '',
      }
    );
    const seed =
      sugeridasTipo.length > 0
        ? sugeridasTipo.map((a) => ({ id: a.accionId, method: a.method }))
        : [];
    setAccionesSeleccionadas(
      buildAccionesSeleccionDesdeModuloConfig(accionesPublicables, seed)
    );
  }, [
    open,
    configCargada,
    accionesPublicables,
    accionesPublicadas,
    tipoSeleccionado,
    componenteActivo,
    label,
    rutaSeleccionada?.name,
    rutaSeleccionada?.path,
    formularioDetalle?.path,
    menuPathInicialNorm,
  ]);

  const seleccionarTipoModulo = useCallback((nextTipoId: string) => {
    const id = String(nextTipoId || '').trim();
    setTipoId(id);
    accionesSeleccionInicializadaRef.current = false;
  }, []);

  const {
    cargandoConfigSeleccionada,
    iniciarConfigNuevo,
    seleccionarConfig,
    seleccionarTitulo,
    seleccionarDescripcion,
  } = useSeleccionConfigModuloParametrizar({
    moduloSlug, catalogoLocal, moduloConfigs, setModuloConfigs, aplicarDesdeConfig, usuarioEligioNuevoRef,
    accionesSeleccionInicializadaRef, setEsModoNuevo, setConfigSlug, setLabel, setDescription,
    setAccionesPublicadas, setAccionesSeleccionadas,
  });

  const handleAccionesSeleccionChange = useCallback((next: Record<string, boolean>) => {
    accionesSeleccionInicializadaRef.current = true;
    setAccionesSeleccionadas(next);
  }, []);

  const {
    configsOpciones,
    titulosOpciones,
    descripcionesOpciones,
    accionesElegidas,
    accionesPayloadPreview,
    accionesMenuPreview,
    vinculacion,
    guardarBloqueadoPor,
    puedeGuardar,
  } = useVistaPreviaModuloParametrizar({
    moduloSlug, catalogoLocal, label, description, rutaId, tipoId, tipoSectionFiltro, configSlug, rutas, rutaSeleccionada,
    formularioDetalle, tipoSeleccionado, configSeleccionada, configPorRuta, componenteActivo, moduloConfigs, moduloTipos,
    accionesPublicables, accionesSeleccionadas, accionesPublicadas,
  });

  const { guardando, guardar } = useGuardadoModuloParametrizar({
    moduloSlug, sectionKey, label, description, rutaId, tipoId, tipoSectionFiltro, configSlug, rutaSeleccionada,
    formularioDetalle, formularioError, tipoSeleccionado, configSeleccionada, accionesElegidas, accionesPublicables, moduloConfigs,
    recargarConfig: cargarConfigExistente, onMenuRefresh, onSaved,
  });

  const refrescarAcciones = useCallback(() => {
    void cargarAccionesCatalogo();
    void cargarConfigExistente({ aplicarPrincipal: false });
  }, [cargarAccionesCatalogo, cargarConfigExistente]);

  return {
    catalogoLocal,
    sectionKey,
    tipoSectionFiltro,
    seleccionarTipoSectionFiltro,
    configSlug,
    configSeleccionada,
    accionesPublicadas,
    configPorRuta,
    configsOpciones,
    titulosOpciones,
    descripcionesOpciones,
    accionesOpciones,
    seleccionarConfig,
    iniciarConfigNuevo,
    seleccionarTitulo,
    seleccionarDescripcion,
    CONFIG_NUEVO,
    esModoNuevo,
    cargandoConfigSeleccionada,
    esEdicionConfig: Boolean(configSlug?.trim() && !esModoNuevo),
    label,
    setLabel,
    description,
    setDescription,
    rutaId,
    setRutaId,
    tipoId,
    seleccionarTipoModulo,
    tipoSeleccionado,
    tiposOpciones,
    tiposLoading,
    rutas,
    rutaSeleccionada,
    rutasLoading,
    ayuda,
    formularioDetalle,
    formularioError,
    cargandoFormulario,
    cargandoAccionesModulo,
    cargandoAccionesCatalogo,
    configCargada,
    moduloConfigs,
    moduloTipos,
    accionesCatalogo: accionesCatalogoFiltrado,
    accionesPublicables,
    componenteActivo,
    accionesSeleccionadas,
    setAccionesSeleccionadas: handleAccionesSeleccionChange,
    accionesIdsSeleccionados,
    accionesElegidas,
    accionesPayloadPreview,
    accionesMenuPreview,
    vinculacion,
    puedeGuardar,
    guardarBloqueadoPor,
    guardando,
    guardar,
    refrescarAcciones,
    refrescarTipos,
  };
}
