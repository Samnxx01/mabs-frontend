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
import { useAjustarAlCambiar } from '../hooks/useAjustarAlCambiar';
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
  /** Última configuración volcada al formulario: recargar tipos o el detalle no debe pisar lo elegido. */
  const configAplicadaRef = useRef<GobernanzaModuloConfigApi | null>(null);
  /** La ruta de la tarjeta solo se preselecciona una vez por apertura; después manda el usuario. */
  const [rutaMenuAplicada, setRutaMenuAplicada] = useState(false);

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

  // Número de la última petición: una respuesta anterior que llegue tarde no pisa la ruta o section actuales.
  const detalleSeqRef = useRef(0);
  const tiposSeqRef = useRef(0);

  /** Pide el detalle del formulario de la ruta; los reinicios síncronos (cargando/error) se ajustan en el render. */
  const cargarFormularioDetalle = useCallback((selectedRutaId: string): Promise<void> => {
    const secuencia = ++detalleSeqRef.current;
    const vigente = () => secuencia === detalleSeqRef.current;
    return fetchGobernanzaModuloFormularioDetalle(selectedRutaId)
      .then((detalle) => {
        if (!vigente()) return;
        if (!detalle?.component && !tipoSeleccionado?.formularioComponent) {
          throw new Error('El formulario no tiene componente asignado en rutaseguridads ni en el tipo.');
        }
        setFormularioDetalle(detalle ?? null);
      })
      .catch((err: unknown) => {
        if (!vigente()) return;
        setFormularioDetalle(null);
        setFormularioError(err instanceof Error ? err.message : 'No se pudo cargar el formulario');
      })
      .finally(() => {
        if (vigente()) setCargandoFormulario(false);
      });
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

  // Al cerrar el modal se reinicia el estado (durante el render); las banderas en ref se reinician en el efecto de abajo.
  useAjustarAlCambiar([open], () => {
    if (open) return;
    setConfigCargada(false);
    setRutaMenuAplicada(false);
    setEsModoNuevo(false);
    setTipoId('');
    setAccionesCatalogoParam([]);
  });

  useEffect(() => {
    if (!open) {
      modalInicializadoRef.current = false;
      usuarioEligioNuevoRef.current = false;
      accionesSeleccionInicializadaRef.current = false;
      configAplicadaRef.current = null;
      return;
    }
    if (modalInicializadoRef.current) return;
    modalInicializadoRef.current = true;
    void refreshRutas();
    void cargarAccionesCatalogo();
    void cargarConfigExistente({ aplicarPrincipal: true });
  }, [open, refreshRutas, cargarAccionesCatalogo, cargarConfigExistente]);

  // Mismas entradas que el efecto de carga: al cambiar alguna se reinicia el detalle o se marca «cargando» durante el render.
  useAjustarAlCambiar([open, rutaId, cargarFormularioDetalle, tipoSeleccionado], () => {
    if (!open || !rutaId) {
      setFormularioDetalle(null);
      setCargandoFormulario(false);
      if (!tipoSeleccionado?.formularioComponent) setFormularioError(null);
      return;
    }
    setCargandoFormulario(true);
    setFormularioError(null);
  });

  useEffect(() => {
    if (!open || !rutaId) {
      detalleSeqRef.current += 1; // lo pedido para la ruta anterior ya no aplica
      return;
    }
    void cargarFormularioDetalle(rutaId);
  }, [open, rutaId, cargarFormularioDetalle, tipoSeleccionado]);

  /** Pide los tipos de una section; `setTiposLoading(false)` ocurre al terminar. */
  const cargarTipos = useCallback((sec: string) => {
    const secuencia = ++tiposSeqRef.current;
    const vigente = () => secuencia === tiposSeqRef.current;
    return fetchGobernanzaModuloTipos(sec)
      .then((res) => { if (vigente()) setModuloTipos(Array.isArray(res.tipos) ? res.tipos : []); })
      .catch(() => { if (vigente()) setModuloTipos([]); })
      .finally(() => { if (vigente()) setTiposLoading(false); });
  }, []);

  const refrescarTipos = useCallback((sectionOverride?: string) => {
    const sec = canonicalGobernanzaTipoSection(sectionOverride || tipoSectionFiltro);
    if (!sec) return Promise.resolve();
    setTiposLoading(true);
    return cargarTipos(sec);
  }, [tipoSectionFiltro, cargarTipos]);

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
      // eslint-disable-next-line react-hooks/set-state-in-effect -- moverlo al render haría que el efecto de carga de tipos (más abajo) viera ya la section correcta y se saltara la petición inicial con la section por defecto que hoy se dispara y se descarta al abrir; cambiaría el número de peticiones.
      setTipoSectionFiltro(fromComp);
      return;
    }
    setTipoSectionFiltro(
      canonicalGobernanzaTipoSection(
        resolverTipoSectionFiltroInicial(null, sectionKey, moduloSlug)
      )
    );
  }, [open, rutaSeleccionada?.component, sectionKey, moduloSlug]);

  // Indicador de carga de tipos: se ajusta en el render con las mismas entradas que el efecto de carga.
  useAjustarAlCambiar([open, tipoSectionFiltro], () => {
    if (open && canonicalGobernanzaTipoSection(tipoSectionFiltro)) setTiposLoading(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;
    const sec = canonicalGobernanzaTipoSection(tipoSectionFiltro);
    if (!sec) return;
    void cargarTipos(sec);
  }, [open, tipoSectionFiltro, cargarTipos]);

  // Con un único tipo disponible se elige solo (ajuste durante el render; deja de cumplirse en cuanto hay tipoId).
  const tipoUnico = moduloTipos.length === 1 ? moduloTipos[0].id : '';
  if (open && configCargada && !tipoId && tipoUnico) setTipoId(tipoUnico);

  // Ruta por defecto (ajuste durante el render): la del menú inicial, una sola vez por apertura;
  // si no hay ruta elegida, la sugerida, la vinculada al módulo o la primera.
  if (open && configCargada && rutas.length) {
    const ridMenu = menuPathInicialNorm ? rutaIdDesdePath(rutas, menuPathInicialNorm) : '';
    if (ridMenu && !rutaMenuAplicada) {
      setRutaMenuAplicada(true);
      if (ridMenu !== rutaId) setRutaId(ridMenu);
    } else if (!rutaId) {
      const destino = sugerida?.id
        || rutas.find((r) => r.vinculadoSlug === moduloSlug)?.id
        || rutas[0]?.id;
      if (destino) setRutaId(destino);
    }
  }

  // Nombre de la ruta como etiqueta por defecto (ajuste durante el render al cambiar el nombre de la ruta).
  useAjustarAlCambiar([open, rutaSeleccionada?.name, catalogoLocal?.label], () => {
    if (!open || !rutaSeleccionada?.name?.trim()) return;
    const nombreRuta = rutaSeleccionada.name.trim();
    setLabel((prev) => {
      const p = prev.trim();
      if (!p || p === catalogoLocal?.label) return nombreRuta;
      return prev;
    });
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open || !configCargada || !rutaId) return;
    const cfg = resolverConfigPorRuta(
      moduloConfigs,
      rutaId,
      rutaSeleccionada?.path || formularioDetalle?.path
    );
    if (!cfg) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- este efecto mezcla estado con la ref accionesSeleccionInicializadaRef (que solo puede escribirse en efectos/handlers) y precede en el mismo commit al efecto de selección inicial, que lee esa ref; separarlos al render cambiaría el orden en que se reinician las acciones.
      setAccionesPublicadas([]);
      accionesSeleccionInicializadaRef.current = false;
      configAplicadaRef.current = null;
      return;
    }
    if (configAplicadaRef.current === cfg) return;

    setConfigSlug(cfg.slug);
    if (cfg.label?.trim() || cfg.nombre?.trim()) setLabel(String(cfg.label || cfg.nombre || '').trim());
    if (cfg.description?.trim()) setDescription(cfg.description.trim());

    const tid = resolverTipoIdDesdeConfig(cfg);
    if (tid) setTipoId(tid);
    // Si el tipo solo trae código y aún no cargó la lista, se reintenta cuando llegue.
    if (tid || !cfg.tipoCodigo) configAplicadaRef.current = cfg;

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
      // eslint-disable-next-line react-hooks/set-state-in-effect -- la siembra inicial de acciones depende de la ref accionesSeleccionInicializadaRef (se marca al sembrar y la reinician otros efectos/handlers); leerla en el render no es válido y se perdería la garantía de «una sola siembra».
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
