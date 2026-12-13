import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { colectarTodasOpcionesPerfilCorporativo, fetchPerfilCorporativoDetallePorId, fetchPerfilesCorporativosCompletos, fetchPerfilesCorporativosScopeOpciones, perfilCorporativoCoincideId, PERFIL_CORPORATIVO_NUEVO_ID, resolvePerfilCorporativoApiId, resolvePerfilCorporativoScopeJwt, type PerfilCorporativoScopeOpcion } from '@/app/services/routesService';
import { useAuth } from '@/app/providers/AuthProvider';
import { toast } from 'react-toastify';
import { getConfigListarRepresenteEmpresarial, getConfiguracionListarUsuarioSociedades, getConfigParametrizacionDireccionCoporativa, getListarUserCoporativoPerfilPublico, postConfiguracionParametrizacionCorporativoPerfil, putConfiguracionParametrizacionActualizarCorporativoPerfil } from '@/app/services/admin/perfilCorporativoService';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { initialFormState, perfilToUpdateForm, opcionDesdePerfil, type PerfilFormState, type PerfilCorporativoDato, type RepresentanteCatalogo, type TipoSociedadCatalogo, type DireccionCatalogo } from './perfilCorporativoTipos';

/**
 * Estado, efectos y acciones de PerfilCorporativo. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePerfilCorporativo() {
  const { user } = useAuth();

  const [perfil, setPerfil] = useState<PerfilCorporativoDato | null>(null);

  const [perfilId, setPerfilId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [updating, setUpdating] = useState(false);

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  const [loadingPerfilesScope, setLoadingPerfilesScope] = useState(false);

  const [loadingPerfilDetalle, setLoadingPerfilDetalle] = useState(false);
  /** Id cuyo detalle falló: no se vuelve a pedir solo (antes se reintentaba sin fin contra el servidor). */
  const [detalleFallido, setDetalleFallido] = useState<string | null>(null);

  const [perfilesScopeOpciones, setPerfilesScopeOpciones] = useState<PerfilCorporativoScopeOpcion[]>([]);

  const [perfilesEnScopeCache, setPerfilesEnScopeCache] = useState<Record<string, unknown>[]>([]);

  const [selectedPerfilScopeId, setSelectedPerfilScopeId] = useState<string | null>(null);

  const [scopeModo, setScopeModo] = useState<'catalogo_completo' | 'tenant_corporativo' | 'legacy'>('legacy');

  const [selectorPerfilEditable, setSelectorPerfilEditable] = useState(true);

  const selectedPerfilRef = useRef<string | null>(null);


  const [representantes, setRepresentantes] = useState<RepresentanteCatalogo[]>([]);

  const [tiposSociedad, setTiposSociedad] = useState<TipoSociedadCatalogo[]>([]);

  const [direcciones, setDirecciones] = useState<DireccionCatalogo[]>([]);


  const [form, setForm] = useState<PerfilFormState>(initialFormState);

  const [updateForm, setUpdateForm] = useState<PerfilFormState>(initialFormState);

  const [modoRegistroNuevo, setModoRegistroNuevo] = useState(true);


  const hayOpcionesPerfil = perfilesScopeOpciones.length > 0;

  const selectedVistaId = selectedPerfilScopeId
    ?? (modoRegistroNuevo ? PERFIL_CORPORATIVO_NUEVO_ID : null);


  const aplicarPerfilAlEstado = useCallback((perfilData: Record<string, unknown>) => {
    const id = resolvePerfilCorporativoApiId(perfilData);
    setPerfil(perfilData);
    setPerfilId(id || null);
    setSelectedPerfilScopeId(id || null);
    selectedPerfilRef.current = id || null;
    setUpdateForm(perfilToUpdateForm(perfilData));
  }, []);


  const fetchCatalogos = (): Promise<void> => Promise.all([
    getConfigListarRepresenteEmpresarial(),
    getConfiguracionListarUsuarioSociedades(),
    getConfigParametrizacionDireccionCoporativa(),
  ])
    .then(([repsRes, socRes, dirRes]) => {
      setRepresentantes(repsRes?.representantes || []);
      setTiposSociedad(Array.isArray(socRes?.sociedades) ? socRes.sociedades : []);
      setDirecciones(dirRes?.direcciones || []);
    })
    .catch((err) => {
      console.error('Error cargando catalogos:', err);
      toast.error('Error al cargar catalogos');
    });


  const fetchPerfilLegacy = useCallback(async (): Promise<Record<string, unknown> | null> => {
    const res = await getListarUserCoporativoPerfilPublico();

    if (res?.ok && res?.perfil) {
      aplicarPerfilAlEstado(res.perfil);
      return res.perfil as Record<string, unknown>;
    }

    setPerfil(null);
    setPerfilId(null);
    setSelectedPerfilScopeId(null);
    setModoRegistroNuevo(true);
    return null;
  }, [aplicarPerfilAlEstado]);


  /** Lee el perfil del alcance; quien la invoque decide si marca las cargas antes. */
  const leerPerfil = useCallback((): Promise<void> => {
    const scope = resolvePerfilCorporativoScopeJwt(user);
    return fetchPerfilesCorporativosScopeOpciones(scope)
      .then(async (respuestaScope) => {
        const { perfilPreferidoId } = respuestaScope;
        let { opciones, selectorEditable, modo } = respuestaScope;

        if (!opciones.length) {
          const todas = await colectarTodasOpcionesPerfilCorporativo();
          if (todas.length) {
            opciones = todas;
            modo = scope.tenantCorporativoId ? 'tenant_corporativo' : 'catalogo_completo';
            selectorEditable = !scope.tenantCorporativoId && todas.length > 1;
          }
        }

        if (modo === 'legacy' || opciones.length === 0) {
          const legacyPerfil = await fetchPerfilLegacy();
          if (legacyPerfil?._id) {
            const opLegacy = opcionDesdePerfil(legacyPerfil);
            setPerfilesScopeOpciones([opLegacy]);
            setScopeModo('catalogo_completo');
            setSelectorPerfilEditable(false);
            setModoRegistroNuevo(false);
          } else {
            setPerfilesScopeOpciones(opciones);
            setScopeModo(modo);
            setSelectorPerfilEditable(selectorEditable);
            setModoRegistroNuevo(true);
            setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
          }
          return;
        }

        setScopeModo(modo);
        setSelectorPerfilEditable(selectorEditable);
        const perfilesCompletos = await fetchPerfilesCorporativosCompletos();
        const idsScope = new Set(opciones.map((o) => o.id));
        const perfilesFiltrados =
          modo === 'catalogo_completo'
            ? perfilesCompletos
            : perfilesCompletos.filter((p) => idsScope.has(resolvePerfilCorporativoApiId(p)));

        const perfilesPorId = new Map(
          perfilesFiltrados.map((p) => [resolvePerfilCorporativoApiId(p), p])
        );
        setPerfilesScopeOpciones(opciones.map((opcion) => ({
          ...opcion,
          publicar: perfilesPorId.get(opcion.id)?.publicar === true,
        })));

        setPerfilesEnScopeCache(perfilesFiltrados);

        const preferido =
          (selectedPerfilRef.current && idsScope.has(selectedPerfilRef.current)
            ? selectedPerfilRef.current
            : null)
          || (perfilPreferidoId && idsScope.has(perfilPreferidoId) ? perfilPreferidoId : null)
          || (modo === 'tenant_corporativo' || opciones.length === 1 ? opciones[0]?.id : null)
          || null;

        if (!preferido && modo === 'catalogo_completo' && opciones.length > 1) {
          setPerfil(null);
          setPerfilId(null);
          selectedPerfilRef.current = null;
          setModoRegistroNuevo(true);
          setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
          return;
        }

        const perfilSeleccionado = preferido
          ? perfilesFiltrados.find((p) => perfilCorporativoCoincideId(p, preferido))
          : undefined;

        if (perfilSeleccionado) {
          aplicarPerfilAlEstado(perfilSeleccionado);
          setModoRegistroNuevo(false);
        } else if (preferido) {
          const detalle = await fetchPerfilCorporativoDetallePorId(preferido, perfilesFiltrados);
          if (detalle) {
            setPerfilesEnScopeCache((prev) => {
              const exists = prev.some((p) => perfilCorporativoCoincideId(p, preferido));
              return exists ? prev : [...prev, detalle];
            });
            aplicarPerfilAlEstado(detalle);
            setModoRegistroNuevo(false);
          } else {
            setSelectedPerfilScopeId(preferido);
            selectedPerfilRef.current = preferido;
            setPerfilId(preferido);
            setModoRegistroNuevo(false);
          }
        } else {
          setPerfil(null);
          setPerfilId(null);
          selectedPerfilRef.current = null;
          setModoRegistroNuevo(true);
          setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
        }
      })
      .catch((err: unknown) => {
        console.error('Error cargando perfil:', err);
        const message = err instanceof Error ? err.message : '';
        if (message.includes('no encontrado') || message.includes('404')) {
          setPerfil(null);
          setPerfilId(null);
          setModoRegistroNuevo(true);
          setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
        } else {
          toast.error('Error al cargar el perfil');
        }
      })
      .finally(() => {
        setLoading(false);
        setLoadingPerfilesScope(false);
      });
  }, [user, aplicarPerfilAlEstado, fetchPerfilLegacy]);


  /** Recarga marcando las cargas (acciones y tiempo real). */
  const fetchPerfil = useCallback((): Promise<void> => {
    setLoading(true);
    setLoadingPerfilesScope(true);
    return leerPerfil();
  }, [leerPerfil]);


  /** Lee el detalle del perfil elegido; quien la invoque marca antes `loadingPerfilDetalle`. */
  const leerDetallePerfil = (id: string): Promise<void> => fetchPerfilCorporativoDetallePorId(id, perfilesEnScopeCache)
    .then((detalle) => {
      if (detalle) {
        setPerfilesEnScopeCache((prev) => {
          const exists = prev.some((p) => perfilCorporativoCoincideId(p, id));
          return exists ? prev : [...prev, detalle];
        });
        aplicarPerfilAlEstado(detalle);
        return;
      }

      toast.error('No se pudo cargar el perfil seleccionado');
      setModoRegistroNuevo(true);
      setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
    })
    .catch((err: unknown) => {
      console.error('Error cargando perfil del scope:', err);
      setDetalleFallido(id);
      toast.error('Error al cargar el perfil seleccionado');
    })
    .finally(() => { setLoadingPerfilDetalle(false); });


  const handleCambioPerfilScope = (id: string, contexto: 'vista' | 'edicion' = 'vista'): Promise<void> => {
    setDetalleFallido(null); // una elección del usuario siempre puede volver a pedirse
    if (id === PERFIL_CORPORATIVO_NUEVO_ID) {
      selectedPerfilRef.current = null;
      setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
      setPerfil(null);
      setPerfilId(null);
      setModoRegistroNuevo(true);
      setForm(initialFormState);
      if (contexto === 'edicion') {
        setIsUpdateModalOpen(false);
      }
      return Promise.resolve();
    }

    selectedPerfilRef.current = id;
    setSelectedPerfilScopeId(id);
    setModoRegistroNuevo(false);
    setLoadingPerfilDetalle(true);
    return leerDetallePerfil(id);
  };


  useEffect(() => {
    void fetchCatalogos();
  }, []);


  // Catalogos (representantes/sociedades/direcciones) en vivo; el perfil solo se recarga si no hay edicion abierta.
  useCorporativoRealtime(async (evento) => {
    await fetchCatalogos();
    if (evento.scopes.includes('perfil') && !isUpdateModalOpen && user) await fetchPerfil();
  }, ['representantes', 'sociedades', 'perfil']);


  // El formulario de edición se rehace desde el perfil cuando cambia el perfil o alguno de sus catálogos.
  useAjustarAlCambiar([perfil, representantes, tiposSociedad, direcciones], () => {
    if (!perfil) return;
    setUpdateForm(perfilToUpdateForm(perfil));
  }, { incluirMontaje: true });


  // Las cargas del perfil se marcan durante el render, con las mismas entradas que cada efecto.
  useAjustarAlCambiar([
    user,
    user?.auth?.tenantScope?.tenantCorporativoId,
    user?.auth?.tenantScope?.tenantGlobalId,
    user?.auth?.tenantScope?.tenantSuperAdminId,
  ], () => {
    if (user) { setLoading(true); setLoadingPerfilesScope(true); setDetalleFallido(null); }
  }, { incluirMontaje: true });
  useAjustarAlCambiar([isUpdateModalOpen], () => {
    if (isUpdateModalOpen && user) { setLoading(true); setLoadingPerfilesScope(true); setDetalleFallido(null); }
  });

  useEffect(() => {
    if (!user) return;
    void leerPerfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recargar solo al cambiar scope JWT
  }, [
    user,
    user?.auth?.tenantScope?.tenantCorporativoId,
    user?.auth?.tenantScope?.tenantGlobalId,
    user?.auth?.tenantScope?.tenantSuperAdminId,
  ]);


  useEffect(() => {
    if (!isUpdateModalOpen || !user) return;
    void leerPerfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUpdateModalOpen]);


  /** Detalle que hay que pedir porque el select quedó con un id sin perfil; cada petición es un objeto nuevo. */
  const [detallePedido, setDetallePedido] = useState<{ id: string } | null>(null);
  useAjustarAlCambiar([selectedPerfilScopeId, perfil, loading, loadingPerfilDetalle], () => {
    const id = selectedPerfilScopeId;
    if (!id || id === PERFIL_CORPORATIVO_NUEVO_ID || id === detalleFallido || perfil || loading || loadingPerfilDetalle) return;
    setModoRegistroNuevo(false);
    setLoadingPerfilDetalle(true);
    setDetallePedido({ id });
  });
  useEffect(() => {
    if (!detallePedido) return;
    selectedPerfilRef.current = detallePedido.id;
    void leerDetallePerfil(detallePedido.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una petición por cada detalle pedido
  }, [detallePedido]);


  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.razon_social?.trim()) {
      toast.error('Debe ingresar la razón social');
      return;
    }

    if (!form.tipo_sociedad) {
      toast.error('Debe seleccionar un tipo de sociedad');
      return;
    }

    setSubmitting(true);

    const payload = {
      ...form,
      publicar: form.publicar === true,
      estado: true,
    };

    try {
      const res = await postConfiguracionParametrizacionCorporativoPerfil(payload);

      if (res?.ok) {
        toast.success('Perfil corporativo registrado');
        await fetchPerfil();
      }
    } catch (err: unknown) {
      console.error('Error registrando perfil:', err);
      toast.error((err as Error).message || 'Error al registrar');
    } finally {
      setSubmitting(false);
    }
  };


  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!perfilId) {
      toast.error('No se encontro el ID del perfil');
      return;
    }

    setUpdating(true);

    try {
      await putConfiguracionParametrizacionActualizarCorporativoPerfil(perfilId, updateForm);

      toast.success('Informacion actualizada');
      setIsUpdateModalOpen(false);
      await fetchPerfil();
    } catch (err: unknown) {
      console.error('Error actualizando perfil:', err);
      toast.error((err as Error).message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };


  const getTipoSociedadDisplay = (tipoSociedad: TipoSociedadCatalogo | string | null | undefined) => {
    if (!tipoSociedad) return '-';
    // Un id en texto no trae nombre ni sigla: se mantiene el resultado vacío de antes.
    if (typeof tipoSociedad === 'string') return '';

    const nombre = tipoSociedad.nombre_sociedad || '';
    const anidado = tipoSociedad.tipo_sociedad;
    const sigla = (anidado && typeof anidado === 'object' ? anidado.tipo_sociedad : '') || '';

    return sigla ? `${nombre} (${sigla})` : nombre;
  };

  return {
    hayOpcionesPerfil,
    selectedVistaId,
    handleCambioPerfilScope,
    handleCreateSubmit,
    handleUpdateSubmit,
    getTipoSociedadDisplay,
    perfil,
    perfilId,
    loading,
    submitting,
    updating,
    isUpdateModalOpen,
    setIsUpdateModalOpen,
    loadingPerfilesScope,
    loadingPerfilDetalle,
    perfilesScopeOpciones,
    selectedPerfilScopeId,
    scopeModo,
    selectorPerfilEditable,
    representantes,
    tiposSociedad,
    direcciones,
    form,
    setForm,
    updateForm,
    setUpdateForm,
    modoRegistroNuevo,
  };
}
