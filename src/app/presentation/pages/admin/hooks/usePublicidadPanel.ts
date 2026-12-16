import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type Publicidad, type PublicidadForm, type DiapositivaForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { abrirAlerta, cerrarAlerta } from '@/app/utils/alertasTransaccion';
import { getRouteCatalog, type RouteCatalogItem } from '@/app/services/routeService';
import inventarioService, { type InventarioTenantGlobalOpcion, type InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import { getEmpleadoGlobalContext, getTenantCorporativos, type TenantCorporativoOption, type TenantGlobalOption } from '@/app/services/empleadoGlobalService';
import { type PublicidadPreviewTarget } from '@/app/presentation/components/admin/PublicidadPreviewDialog';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { getPublicidadImageUrls, obtenerTiposPublicidad, listarEtiquetasPublicidad, renombrarEtiquetaPublicidad, MAX_IMAGENES_PUBLICIDAD, MAX_DIAPOSITIVAS_PUBLICIDAD, type TipoPublicidad } from '@/app/services/contenidoDestacadoService';
import { getApi, getSeguridadRutasListarRutasPublic, deleteApi, putApi, postApi, putApi2 } from '@/app/services/admin/publicidadPanelService';
import { stripHtml, API_BASE_URL, LIST_URL, SAVE_URL, UPDATE_URL, DELETE_URL, NONE_VALUE, emptyDiapositiva, emptyForm, getPublicidadId, diapositivasDeRegistro, normalizeRoutePath, mapPublicRouteCatalog, esFormularioOSubformulario, routeMatchesSearch, optionMatchesSearch, appendPublicidadFields } from './publicidadPanelTipos';

/**
 * Estado, efectos y acciones de PublicidadPanel. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePublicidadPanel() {
  const [data, setData] = useState<Publicidad[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [form, setForm] = useState<PublicidadForm>(emptyForm);

  const [submitting, setSubmitting] = useState(false);

  const [updatingId, setUpdatingId] = useState('');

  const [routes, setRoutes] = useState<RouteCatalogItem[]>([]);

  const [tenantScopedRoutes, setTenantScopedRoutes] = useState<RouteCatalogItem[] | null>(null);

  const [securityRoutes, setSecurityRoutes] = useState<RouteCatalogItem[]>([]);

  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<InventarioTenantSuperAdminOpcion[]>([]);

  const [tenantGlobalesAutorizacion, setTenantGlobalesAutorizacion] = useState<InventarioTenantGlobalOpcion[]>([]);

  const [tenantGlobales, setTenantGlobales] = useState<TenantGlobalOption[]>([]);

  const [tenantCorporativos, setTenantCorporativos] = useState<TenantCorporativoOption[]>([]);

  const [buttonRouteSearch, setButtonRouteSearch] = useState('');

  const [seccionRouteSearch, setSeccionRouteSearch] = useState('');

  /** Busqueda del selector de ruta dentro de las diapositivas. */
  const [diapoRouteSearch, setDiapoRouteSearch] = useState('');

  const [previewTarget, setPreviewTarget] = useState<PublicidadPreviewTarget | null>(null);

  const [tiposPublicidad, setTiposPublicidad] = useState<TipoPublicidad[]>([]);

  const [etiquetasServidor, setEtiquetasServidor] = useState<string[]>([]);

  const [renombrandoEtiqueta, setRenombrandoEtiqueta] = useState(false);

  /** Evita sobrescribir el orden cuando el usuario lo escribe a mano. */
  const [prioridadTocada, setPrioridadTocada] = useState(false);

  const [tiposDialogAbierto, setTiposDialogAbierto] = useState(false);

  /** Modal del formulario de alta/edición (incluye el carrusel y sus diapositivas). */
  const [formularioAbierto, setFormularioAbierto] = useState(false);

  /** Vista previa del home (carrusel + widgets) con acceso directo a editar cada registro. */
  const [homePreviewAbierto, setHomePreviewAbierto] = useState(false);

  /** true cuando el usuario escribe una etiqueta nueva en vez de reutilizar una existente. */
  const [etiquetaNueva, setEtiquetaNueva] = useState(false);

  // Nombre visible del tipo; si el catálogo aún no cargó se muestra el código.
  const etiquetaDeTipo = useCallback(
    (codigo?: string): string =>
      tiposPublicidad.find((tipo) => tipo.codigo === codigo)?.nombre || codigo || 'Sin tipo',
    [tiposPublicidad]
  );

  const rutaHome = getGovernedPublicHomePath();

  /** Id del registro en edición: vacío significa alta nueva. */
  const [editandoId, setEditandoId] = useState('');

  const [eliminandoId, setEliminandoId] = useState('');

  /** Imágenes que ya tiene el registro en edición, para saber qué se reemplaza. */
  const [imagenesActuales, setImagenesActuales] = useState<string[]>([]);

  const [tenantGlobalSearch, setTenantGlobalSearch] = useState('');

  const [formRouteSearch, setFormRouteSearch] = useState('');

  const activeCount = useMemo(() => data.filter((pub) => pub.estado === true).length, [data]);

  /**
   * Siguiente orden libre: el mayor de los registros que comparten ruta más uno,
   * para que un contenido nuevo se ubique al frente sin escribir el número.
   */
  const siguientePrioridad = useMemo(() => {
    const mismaRuta = data.filter((pub) => String(pub.seccionPath || '') === String(form.seccionPath || ''));
    const base = mismaRuta.length ? mismaRuta : data;
    const mayor = base.reduce((max, pub) => Math.max(max, Number(pub.prioridad ?? 0)), 0);
    return mayor + 1;
  }, [data, form.seccionPath]);

  /**
   * Etiquetas disponibles: las del servidor más las de los registros cargados,
   * para que el selector refleje siempre todas las que existen.
   */
  const etiquetasExistentes = useMemo(() => {
    const delListado = data.map((pub) => String(pub.etiqueta || '').trim()).filter(Boolean);
    return [...new Set([...etiquetasServidor, ...delListado])].sort();
  }, [data, etiquetasServidor]);

  const tenantGlobalOptions = useMemo(() => {
    const byId = new Map<string, TenantGlobalOption>();
    tenantGlobales
      .filter((tenant) => !form.tenantSuperAdminId || tenant.tenantSuperAdminId === form.tenantSuperAdminId)
      .forEach((tenant) => {
        byId.set(tenant.id, tenant);
      });
    tenantGlobalesAutorizacion.forEach((tenant) => {
      byId.set(tenant.iud, {
        id: tenant.iud,
        label: tenant.codigoJerarquia ? `${tenant.codigoJerarquia} - ${tenant.label}` : tenant.label,
        tenantSuperAdminId: form.tenantSuperAdminId || undefined,
      });
    });
    return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [form.tenantSuperAdminId, tenantGlobales, tenantGlobalesAutorizacion]);

  const currentFormRoutes = useMemo(
    () => (form.tenantSuperAdminId ? tenantScopedRoutes ?? [] : routes),
    [form.tenantSuperAdminId, routes, tenantScopedRoutes]
  );

  const filteredSecurityRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, buttonRouteSearch)),
    [buttonRouteSearch, securityRoutes]
  );

  const filteredDiapoRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, diapoRouteSearch)),
    [diapoRouteSearch, securityRoutes]
  );

  const filteredSeccionRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, seccionRouteSearch)),
    [seccionRouteSearch, securityRoutes]
  );

  const filteredTenantGlobalOptions = useMemo(
    () => tenantGlobalOptions.filter((tenant) => optionMatchesSearch(tenant.label, tenantGlobalSearch)),
    [tenantGlobalOptions, tenantGlobalSearch]
  );

  const filteredFormRoutes = useMemo(
    () => currentFormRoutes.filter((route) => routeMatchesSearch(route, formRouteSearch)),
    [currentFormRoutes, formRouteSearch]
  );

  /** `silent`: recarga en vivo sin spinner ni borrar el error visible (otro admin guardó cambios). */
  // Las recargas en vivo no se acumulan: si ya hay una lectura del listado en curso, solo se anota que falta otra
  // (una sola) para cuando termine, en vez de lanzar una petición pesada por cada evento recibido.
  const lecturaEnCursoRef = useRef(false);
  const recargaPendienteRef = useRef(false);
  const fetchData = useCallback(async (silent = false): Promise<void> => {
    if (silent && lecturaEnCursoRef.current) {
      recargaPendienteRef.current = true;
      return;
    }
    lecturaEnCursoRef.current = true;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await getApi(LIST_URL);
      setData(res?.publicidades || res?.publicidad || []);
    } catch (err: any) {
      if (!silent) setError(err.message || 'Error al cargar datos');
    } finally {
      if (!silent) setLoading(false);
      lecturaEnCursoRef.current = false;
      if (recargaPendienteRef.current) {
        recargaPendienteRef.current = false;
        void fetchData(true);
      }
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  // El listado del admin también se mantiene al día cuando otra sesión guarda, activa o elimina.
  useContenidoPublicoEnVivo('home-contenido', () => { void fetchData(true); });


  // Al crear, el orden se sugiere solo; si el usuario lo escribe, se respeta.
  useEffect(() => {
    if (editandoId || prioridadTocada) return;
    setForm((prev) => (
      prev.prioridad === String(siguientePrioridad)
        ? prev
        : { ...prev, prioridad: String(siguientePrioridad) }
    ));
  }, [editandoId, prioridadTocada, siguientePrioridad]);


  // Catálogo parametrizable: las opciones del selector salen de la BD.
  useEffect(() => {
    let mounted = true;
    void obtenerTiposPublicidad().then((tipos) => {
      if (mounted) setTiposPublicidad(tipos);
    });
    void listarEtiquetasPublicidad().then((etiquetas) => {
      if (mounted) setEtiquetasServidor(etiquetas);
    });
    return () => {
      mounted = false;
    };
  }, []);


  useEffect(() => {
    let mounted = true;

    const loadOptions = async (): Promise<void> => {
      try {
        const [routeRows, publicRoutesRes, tenantCtx, autorizacionCtx] = await Promise.all([
          getRouteCatalog(),
          getSeguridadRutasListarRutasPublic(API_BASE_URL),
          getEmpleadoGlobalContext(),
          inventarioService.obtenerFormulariosAutorizacionOpciones(undefined),
        ]);
        if (!mounted) return;
        const publicPayload: any = publicRoutesRes;
        const publicRoutes = mapPublicRouteCatalog(Array.isArray(publicPayload?.data) ? publicPayload.data : []);
        const byId = new Map<string, RouteCatalogItem>();
        [...routeRows, ...publicRoutes].filter((route) => route.iud && route.path).forEach((route) => {
          byId.set(route.iud, route);
        });
        const allRoutes = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        const formRoutes = allRoutes.filter(esFormularioOSubformulario);
        const rutasAutorizacion = (autorizacionCtx.formularios || []).map((route) => ({
          iud: route.id,
          path: normalizeRoutePath(route.path),
          layout: 'AdminLayout',
          component: String(route.component || ''),
          name: route.name || route.path,
          icon: null,
          tipoNodo: route.tipoNodo,
          tipoNodoId: null,
          accessType: [],
        } as RouteCatalogItem));
        const formById = new Map<string, RouteCatalogItem>();
        [...formRoutes, ...rutasAutorizacion].filter((route) => route.iud && route.path).forEach((route) => {
          formById.set(route.iud, route);
        });
        setSecurityRoutes(allRoutes);
        setRoutes([...formById.values()].sort((a, b) => a.name.localeCompare(b.name)));
        setTenantScopedRoutes(null);
        setTenantSuperAdmins(autorizacionCtx.tenantSuperAdmins || []);
        setTenantGlobalesAutorizacion(autorizacionCtx.tenantGlobales || []);
        setTenantGlobales(tenantCtx.tenantGlobales);
      } catch {
        if (!mounted) return;
        setRoutes([]);
        setTenantScopedRoutes(null);
        setSecurityRoutes([]);
        setTenantSuperAdmins([]);
        setTenantGlobalesAutorizacion([]);
        setTenantGlobales([]);
      }
    };

    void loadOptions();

    return () => {
      mounted = false;
    };
  }, []);


  useEffect(() => {
    let mounted = true;

    const loadCorporativos = async (): Promise<void> => {
      try {
        const rows = await getTenantCorporativos(form.tenantGlobalId ? { tenantGlobal: form.tenantGlobalId } : undefined);
        if (!mounted) return;
        setTenantCorporativos(rows);
      } catch {
        if (!mounted) return;
        setTenantCorporativos([]);
      }
    };

    void loadCorporativos();

    return () => {
      mounted = false;
    };
  }, [form.tenantGlobalId]);


  useEffect(() => {
    if (!form.tenantSuperAdminId) {
      setTenantScopedRoutes(null);
      return;
    }
    let mounted = true;

    const loadTenantSuperAdminOptions = async (): Promise<void> => {
      try {
        const data = await inventarioService.obtenerFormulariosAutorizacionOpciones(form.tenantSuperAdminId);
        if (!mounted) return;
        const rutasAutorizacion = (data.formularios || []).map((route) => ({
          iud: route.id,
          path: normalizeRoutePath(route.path),
          layout: 'AdminLayout',
          component: String(route.component || ''),
          name: route.name || route.path,
          icon: null,
          tipoNodo: route.tipoNodo,
          tipoNodoId: null,
          accessType: [],
        } as RouteCatalogItem));
        setTenantScopedRoutes(rutasAutorizacion.sort((a, b) => a.name.localeCompare(b.name)));
        setTenantGlobalesAutorizacion(data.tenantGlobales || []);
      } catch {
        if (!mounted) return;
        setTenantScopedRoutes([]);
        setTenantGlobalesAutorizacion([]);
      }
    };

    void loadTenantSuperAdminOptions();

    return () => {
      mounted = false;
    };
  }, [form.tenantSuperAdminId]);


  useEffect(() => {
    if (!form.tenantGlobalId) return;
    const tenantStillAllowed = tenantGlobalOptions.some((tenant) => tenant.id === form.tenantGlobalId);
    if (!tenantStillAllowed) {
      setForm((prev) => ({
        ...prev,
        tenantGlobalId: '',
        tenantCorporativoId: '',
      }));
    }
  }, [form.tenantGlobalId, tenantGlobalOptions]);


  useEffect(() => {
    const selectedRouteId = form.routeIds[0];
    if (!selectedRouteId) return;
    const routeStillAllowed = currentFormRoutes.some((route) => route.iud === selectedRouteId);
    if (!routeStillAllowed) {
      setForm((prev) => ({
        ...prev,
        routeIds: [],
        routePaths: [],
      }));
    }
  }, [currentFormRoutes, form.routeIds]);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSuccess('');
    // Escribir el orden a mano desactiva la sugerencia automática.
    if (name === 'prioridad') setPrioridadTocada(true);
    setForm((prev) => ({ ...prev, [name]: value }));
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seleccionados = Array.from(e.target.files || []);
    setSuccess('');

    if (seleccionados.length > MAX_IMAGENES_PUBLICIDAD) {
      setError(`Se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes por registro.`);
      setForm((prev) => ({ ...prev, imgs: seleccionados.slice(0, MAX_IMAGENES_PUBLICIDAD) }));
      return;
    }

    setError('');
    setForm((prev) => ({ ...prev, imgs: seleccionados }));
  };


  const quitarImagenSeleccionada = (indice: number): void => {
    setForm((prev) => ({ ...prev, imgs: prev.imgs.filter((_, i) => i !== indice) }));
  };


  // ── Diapositivas del carrusel ───────────────────────────────────────────────
  const agregarDiapositiva = (): void => {
    setSuccess('');
    setForm((prev) => (
      prev.diapositivas.length >= MAX_DIAPOSITIVAS_PUBLICIDAD
        ? prev
        : { ...prev, diapositivas: [...prev.diapositivas, { ...emptyDiapositiva }] }
    ));
  };


  const actualizarDiapositiva = (indice: number, cambios: Partial<DiapositivaForm>): void => {
    setSuccess('');
    setForm((prev) => ({
      ...prev,
      diapositivas: prev.diapositivas.map((diapo, i) => (i === indice ? { ...diapo, ...cambios } : diapo)),
    }));
  };


  const quitarDiapositiva = (indice: number): void => {
    setForm((prev) => ({ ...prev, diapositivas: prev.diapositivas.filter((_, i) => i !== indice) }));
  };


  /** Con diapositivas cargadas, la imagen la aporta cada una, no el registro. */
  const usaDiapositivas = form.presentacion === 'CARRUSEL' && form.diapositivas.length > 0;


  /** El tipo ENCABEZADO es solo texto: no pide imagen ni subtítulo. */
  const esSoloTexto = form.presentacion === 'ENCABEZADO'
    || tiposPublicidad.find((tipo) => tipo.codigo === form.presentacion)?.visual?.render === 'ENCABEZADO';


  const selectedRouteValue = form.routeIds[0] || NONE_VALUE;


  const selectRoute = (routeId: string): void => {
    setSuccess('');
    const route = currentFormRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      routeIds: route ? [route.iud] : [],
      routePaths: route ? [route.path] : [],
    }));
  };


  const selectSeccionRuta = (routeId: string): void => {
    setSuccess('');
    const route = securityRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      seccionRutaId: route ? route.iud : '',
      seccionPath: route ? route.path : '',
    }));
  };


  const selectButtonLinkRoute = (routeId: string): void => {
    setSuccess('');
    const route = securityRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      buttonLink: route ? route.path : '',
    }));
  };


  /** Id de una referencia populada o cruda (iud público u ObjectId legacy). */
  const refId = (ref: any): string =>
    String((typeof ref === 'object' && ref !== null ? (ref.iud || ref._id || ref.id) : ref) || '');


  /** Carga un registro existente en el formulario para editarlo. */
  const editarRegistro = (pub: Publicidad): void => {
    const id = getPublicidadId(pub);
    if (!id) return;

    setError('');
    setSuccess('');
    setEditandoId(id);
    setImagenesActuales(getPublicidadImageUrls(pub));
    // Si la etiqueta del registro ya no está en el listado, se edita como texto libre.
    setEtiquetaNueva(!etiquetasExistentes.includes(String(pub.etiqueta || '').trim()));
    setForm({
      tittle: pub.tittle || '',
      subtittle: pub.subtittle || '',
      body: pub.body || '',
      etiqueta: pub.etiqueta || '',
      presentacion: pub.presentacion || 'SECCION',
      ajusteImagen: pub.ajusteImagen === 'CONTAIN' ? 'CONTAIN' : 'COVER',
      prioridad: String(pub.prioridad ?? 0),
      seccionRutaId: refId(pub.seccionRuta),
      seccionPath: pub.seccionPath || '',
      puntosClave: (pub.puntosClave || []).join('\n'),
      price: pub.price || '',
      buttonText: pub.buttonText || '',
      buttonLink: pub.buttonLink || '',
      patrocinadorCorporativoId: pub.patrocinadorCorporativoId || '',
      patrocinadorReferidos: pub.patrocinadorReferidos || '',
      bannerResponsive: pub.bannerResponsive || null,
      imagenModo: pub.imagenModo || 'LATERAL',
      buttonAction: pub.buttonAction || 'AUTO',
      estado: pub.estado !== false,
      scopeTipo: pub.scope?.tipo || 'GENERAL',
      tenantSuperAdminId: '',
      tenantGlobalId: refId(pub.scope?.tenantGlobal),
      tenantCorporativoId: refId(pub.scope?.tenantCorporativo),
      routeIds: (pub.scope?.rutasSeguridad || []).map(refId).filter(Boolean),
      routePaths: pub.scope?.rutasPaths || [],
      // Las imagenes solo se reemplazan si se eligen nuevas.
      imgs: [],
      diapositivas: diapositivasDeRegistro(pub),
    });

    setFormularioAbierto(true);
  };


  /** Alta nueva: formulario limpio dentro del modal. */
  const abrirNuevo = (): void => {
    setError('');
    setSuccess('');
    setEditandoId('');
    setImagenesActuales([]);
    setEtiquetaNueva(false);
    setForm(emptyForm);
    setFormularioAbierto(true);
  };


  const cancelarEdicion = (): void => {
    setFormularioAbierto(false);
    setEditandoId('');
    setImagenesActuales([]);
    setEtiquetaNueva(false);
    setForm(emptyForm);
    setError('');
    setSuccess('');
  };


  /**
   * Renombra la etiqueta seleccionada. El nuevo valor reemplaza al anterior en
   * todos los registros que lo usaban, para que ninguno quede desactualizado.
   */
  const handleRenombrarEtiqueta = async (): Promise<void> => {
    const actual = form.etiqueta.trim();
    if (!actual) return;

    const nueva = typeof window !== 'undefined'
      ? window.prompt(`Nuevo nombre para la etiqueta "${actual}":`, actual)
      : null;
    if (nueva === null) return;

    const destino = nueva.trim();
    if (!destino || destino === actual) return;

    setRenombrandoEtiqueta(true);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta('Renombrando etiqueta…');

    try {
      const respuesta = await renombrarEtiquetaPublicidad(actual, destino);
      setForm((prev) => ({ ...prev, etiqueta: destino }));
      setEtiquetasServidor(await listarEtiquetasPublicidad());
      const mensaje = respuesta?.msg || 'Etiqueta actualizada.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      await fetchData();
    } catch (err: any) {
      const mensaje = err?.message || 'No se pudo renombrar la etiqueta';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setRenombrandoEtiqueta(false);
    }
  };


  const handleEliminar = async (pub: Publicidad): Promise<void> => {
    const id = getPublicidadId(pub);
    if (!id) return;

    const etiqueta = pub.etiqueta || stripHtml(pub.tittle) || 'este registro';
    if (typeof window !== 'undefined' && !window.confirm(`¿Eliminar "${etiqueta}"? Esta accion no se puede deshacer.`)) {
      return;
    }

    setEliminandoId(id);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta('Eliminando publicidad…');

    try {
      await deleteApi(DELETE_URL, id);
      if (editandoId === id) cancelarEdicion();
      setSuccess('Publicidad eliminada correctamente.');
      cerrarAlerta(alerta, 'success', 'Publicidad eliminada correctamente.');
      await fetchData();
    } catch (err: any) {
      const mensaje = err.message || 'Error al eliminar';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setEliminandoId('');
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta(editandoId ? 'Guardando cambios…' : 'Creando publicidad…');

    try {
      // Al editar, la imagen actual se conserva si no se elige una nueva.
      if (form.imgs.length > MAX_IMAGENES_PUBLICIDAD) {
        throw new Error(`Se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes por registro.`);
      }
      if (!form.etiqueta.trim()) {
        throw new Error('Escribe una etiqueta para identificar el registro.');
      }
      // El editor enriquecido nunca entrega cadena vacia: se valida el texto sin formato.
      if (!stripHtml(form.tittle)) {
        throw new Error('Escribe el titulo.');
      }
      if (!stripHtml(form.body)) {
        throw new Error('Escribe la descripcion.');
      }
      const formParaGuardar = form.scopeTipo === 'TENANT_RUTA' && !form.routePaths.length && form.seccionPath
        ? { ...form, routePaths: [form.seccionPath], routeIds: form.seccionRutaId ? [form.seccionRutaId] : [] }
        : form;
      if (formParaGuardar.scopeTipo === 'TENANT_RUTA' && formParaGuardar.routePaths.length === 0) {
        throw new Error('Selecciona al menos una ruta de seguridad.');
      }

      const body = new FormData();
      appendPublicidadFields(body, formParaGuardar);
      // Todas van con el mismo nombre: express-fileupload las entrega como arreglo.
      // Las imágenes de las diapositivas se anexan después, y cada diapositiva
      // guarda el índice que le corresponde dentro de ese arreglo.
      const archivos: File[] = [...form.imgs];
      const diapositivasPayload = form.diapositivas.map((diapo, orden) => {
        let imagenIndice = -1;
        if (diapo.archivo) {
          imagenIndice = archivos.length;
          archivos.push(diapo.archivo);
        }
        return {
          tittle: diapo.tittle,
          subtittle: diapo.subtittle,
          body: diapo.body,
          price: diapo.price,
          buttonText: diapo.buttonText,
          buttonLink: diapo.buttonLink,
          imgId: diapo.imgId,
          imagenIndice,
          orden,
        };
      });

      if (archivos.length > MAX_IMAGENES_PUBLICIDAD) {
        throw new Error(`Entre la galeria y las diapositivas se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes.`);
      }

      body.append('diapositivas', JSON.stringify(diapositivasPayload));
      // Los primeros archivos son la galeria del registro; los siguientes
      // pertenecen a cada diapositiva y no deben tocar la imagen principal.
      body.append('galeriaCount', String(form.imgs.length));
      archivos.forEach((archivo) => body.append('img', archivo));

      if (editandoId) {
        await putApi(UPDATE_URL, editandoId, body);
      } else {
        await postApi(SAVE_URL, body);
      }

      const mensaje = editandoId
        ? 'Publicidad actualizada correctamente.'
        : 'Publicidad guardada correctamente.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      setFormularioAbierto(false);
      setEditandoId('');
      setImagenesActuales([]);
      setForm(emptyForm);
      await fetchData();
    } catch (err: any) {
      const mensaje = err.message || 'Error al guardar';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setSubmitting(false);
    }
  };


  const handleToggleEstado = async (pub: Publicidad) => {
    const id = getPublicidadId(pub);
    if (!id) return;

    setUpdatingId(id);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta(pub.estado ? 'Desactivando publicidad…' : 'Activando publicidad…');

    try {
      const body = new FormData();
      appendPublicidadFields(body, pub, pub.estado !== true);
      await putApi2(UPDATE_URL, id, body);
      const mensaje = pub.estado ? 'Publicidad desactivada.' : 'Publicidad activada.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      await fetchData();
    } catch (err: any) {
      const mensaje = err.message || 'Error al actualizar estado';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setUpdatingId('');
    }
  };

  return {
    etiquetaDeTipo,
    rutaHome,
    activeCount,
    etiquetasExistentes,
    tenantGlobalOptions,
    currentFormRoutes,
    filteredSecurityRoutes,
    filteredDiapoRoutes,
    filteredSeccionRoutes,
    filteredTenantGlobalOptions,
    filteredFormRoutes,
    fetchData,
    handleChange,
    handleFileChange,
    quitarImagenSeleccionada,
    agregarDiapositiva,
    actualizarDiapositiva,
    quitarDiapositiva,
    usaDiapositivas,
    esSoloTexto,
    selectedRouteValue,
    selectRoute,
    selectSeccionRuta,
    selectButtonLinkRoute,
    editarRegistro,
    abrirNuevo,
    cancelarEdicion,
    handleRenombrarEtiqueta,
    handleEliminar,
    handleSubmit,
    handleToggleEstado,
    data,
    loading,
    error,
    success,
    setSuccess,
    form,
    setForm,
    submitting,
    updatingId,
    securityRoutes,
    tenantSuperAdmins,
    tenantCorporativos,
    buttonRouteSearch,
    setButtonRouteSearch,
    seccionRouteSearch,
    setSeccionRouteSearch,
    diapoRouteSearch,
    setDiapoRouteSearch,
    previewTarget,
    setPreviewTarget,
    tiposPublicidad,
    setTiposPublicidad,
    renombrandoEtiqueta,
    tiposDialogAbierto,
    setTiposDialogAbierto,
    formularioAbierto,
    homePreviewAbierto,
    setHomePreviewAbierto,
    etiquetaNueva,
    setEtiquetaNueva,
    editandoId,
    eliminandoId,
    imagenesActuales,
    tenantGlobalSearch,
    setTenantGlobalSearch,
    formRouteSearch,
    setFormRouteSearch,
  };
}

/** Forma del estado y acciones que devuelve `usePublicidadPanel` (la usan los componentes de sección). */
export type PublicidadPanelEstado = ReturnType<typeof usePublicidadPanel>;
