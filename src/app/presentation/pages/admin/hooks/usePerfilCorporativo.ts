import { useLecturaVigente } from '@/app/hooks/gobernanza/useLecturaVigente';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { colectarTodasOpcionesPerfilCorporativo, fetchPerfilCorporativoDetallePorId, fetchPerfilesCorporativosCompletos, fetchPerfilesCorporativosScopeOpciones, perfilCorporativoCoincideId, PERFIL_CORPORATIVO_NUEVO_ID, resolvePerfilCorporativoApiId, resolvePerfilCorporativoScopeJwt, type PerfilCorporativoScopeOpcion } from '@/app/services/routesService';
import { useAuth } from '@/app/providers/AuthProvider';
import { toast } from 'react-toastify';
import { getConfigListarRepresenteEmpresarial, getConfiguracionListarUsuarioSociedades, getConfigParametrizacionDireccionCoporativa, getListarUserCoporativoPerfilPublico, postConfiguracionParametrizacionCorporativoPerfil, putConfiguracionParametrizacionActualizarCorporativoPerfil } from '@/app/services/admin/perfilCorporativoService';
import { initialFormState, perfilToUpdateForm, opcionDesdePerfil } from './perfilCorporativoTipos';

/**
 * Estado, efectos y acciones de PerfilCorporativo. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePerfilCorporativo() {
  const { user } = useAuth();

  const [perfil, setPerfil] = useState<any>(null);

  const [perfilId, setPerfilId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [updating, setUpdating] = useState(false);

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  const [loadingPerfilesScope, setLoadingPerfilesScope] = useState(false);

  const [loadingPerfilDetalle, setLoadingPerfilDetalle] = useState(false);

  const [perfilesScopeOpciones, setPerfilesScopeOpciones] = useState<PerfilCorporativoScopeOpcion[]>([]);

  const [perfilesEnScopeCache, setPerfilesEnScopeCache] = useState<Record<string, any>[]>([]);

  const [selectedPerfilScopeId, setSelectedPerfilScopeId] = useState<string | null>(null);

  const [scopeModo, setScopeModo] = useState<'catalogo_completo' | 'tenant_corporativo' | 'legacy'>('legacy');

  const [selectorPerfilEditable, setSelectorPerfilEditable] = useState(true);

  const selectedPerfilRef = useRef<string | null>(null);


  const [representantes, setRepresentantes] = useState<any[]>([]);

  const [tiposSociedad, setTiposSociedad] = useState<any[]>([]);

  const [direcciones, setDirecciones] = useState<any[]>([]);


  const [form, setForm] = useState(initialFormState);

  const [updateForm, setUpdateForm] = useState(initialFormState);

  const [modoRegistroNuevo, setModoRegistroNuevo] = useState(true);


  const hayOpcionesPerfil = perfilesScopeOpciones.length > 0;

  const selectedVistaId = selectedPerfilScopeId
    ?? (modoRegistroNuevo ? PERFIL_CORPORATIVO_NUEVO_ID : null);


  const aplicarPerfilAlEstado = useCallback((perfilData: Record<string, any>) => {
    const id = resolvePerfilCorporativoApiId(perfilData);
    setPerfil(perfilData);
    setPerfilId(id || null);
    setSelectedPerfilScopeId(id || null);
    selectedPerfilRef.current = id || null;
    setUpdateForm(perfilToUpdateForm(perfilData));
  }, []);


  const lecturaCatalogos = useLecturaVigente();
  const lecturaPerfil = useLecturaVigente();
  const fetchCatalogos = async () => {
    const vigente = lecturaCatalogos.iniciar();
    try {
      const [repsRes, socRes, dirRes] = await Promise.all([
        getConfigListarRepresenteEmpresarial(),
        getConfiguracionListarUsuarioSociedades(),
        getConfigParametrizacionDireccionCoporativa(),
      ]);

      if (!vigente()) return;
      setRepresentantes(repsRes?.representantes || []);
      setTiposSociedad(Array.isArray(socRes?.sociedades) ? socRes.sociedades : []);
      setDirecciones(dirRes?.direcciones || []);
    } catch (err) {
      if (!vigente()) return;
      toast.error('Error al cargar catalogos');
    }
  };


  const fetchPerfilLegacy = async (vigente: () => boolean): Promise<Record<string, unknown> | null> => {
    const res = await getListarUserCoporativoPerfilPublico();

    if (!vigente()) return null;
    if (res?.ok && res?.perfil) {
      aplicarPerfilAlEstado(res.perfil);
      return res.perfil as Record<string, unknown>;
    }

    setPerfil(null);
    setPerfilId(null);
    setSelectedPerfilScopeId(null);
    setModoRegistroNuevo(true);
    return null;
  };


  const fetchPerfil = useCallback(async () => {
    const vigente = lecturaPerfil.iniciar();
    setLoadingPerfilDetalle(false);
    setLoading(true);
    setLoadingPerfilesScope(true);

    try {
      const scope = resolvePerfilCorporativoScopeJwt(user);
      let { opciones, selectorEditable, modo, perfilPreferidoId } = await fetchPerfilesCorporativosScopeOpciones(scope);
      if (!vigente()) return;

      if (!opciones.length) {
        const todas = await colectarTodasOpcionesPerfilCorporativo();
        if (!vigente()) return;
        if (todas.length) {
          opciones = todas;
          modo = scope.tenantCorporativoId ? 'tenant_corporativo' : 'catalogo_completo';
          selectorEditable = !scope.tenantCorporativoId && todas.length > 1;
        }
      }

      if (modo === 'legacy' || opciones.length === 0) {
        const legacyPerfil = await fetchPerfilLegacy(vigente);
        if (!vigente()) return;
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
      if (!vigente()) return;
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
        if (!vigente()) return;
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
          setPerfil(null);
          setPerfilId(null);
          setUpdateForm(initialFormState);
          setModoRegistroNuevo(false);
        }
      } else {
        setPerfil(null);
        setPerfilId(null);
        selectedPerfilRef.current = null;
        setModoRegistroNuevo(true);
        setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
      }
    } catch (err: unknown) {
      if (!vigente()) return;
      const message = err instanceof Error ? err.message : '';
      if (message.includes('no encontrado') || message.includes('404')) {
        setPerfil(null);
        setPerfilId(null);
        setModoRegistroNuevo(true);
        setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
      } else {
        toast.error('Error al cargar el perfil');
      }
    } finally {
      if (vigente()) {
        setLoading(false);
        setLoadingPerfilesScope(false);
      }
    }
  }, [user, aplicarPerfilAlEstado, lecturaPerfil]);


  const handleCambioPerfilScope = async (id: string, contexto: 'vista' | 'edicion' = 'vista') => {
    const vigente = lecturaPerfil.iniciar();
    setLoading(false);
    setLoadingPerfilesScope(false);
    setLoadingPerfilDetalle(false);
    setPerfil(null);
    setPerfilId(null);
    setUpdateForm(initialFormState);
    if (id === PERFIL_CORPORATIVO_NUEVO_ID) {
      selectedPerfilRef.current = null;
      setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
      setModoRegistroNuevo(true);
      setForm(initialFormState);
      if (contexto === 'edicion') {
        setIsUpdateModalOpen(false);
      }
      return;
    }

    selectedPerfilRef.current = id;
    setSelectedPerfilScopeId(id);
    setModoRegistroNuevo(false);
    setLoadingPerfilDetalle(true);
    try {
      const detalle = await fetchPerfilCorporativoDetallePorId(id, perfilesEnScopeCache);
      if (!vigente()) return;
      if (detalle) {
        setPerfilesEnScopeCache((prev) => {
          const exists = prev.some((p) => perfilCorporativoCoincideId(p, id));
          return exists ? prev : [...prev, detalle];
        });
        aplicarPerfilAlEstado(detalle);
        return;
      }

      throw new Error('Perfil no disponible');
    } catch {
      if (!vigente()) return;
      selectedPerfilRef.current = null;
      setSelectedPerfilScopeId(PERFIL_CORPORATIVO_NUEVO_ID);
      setModoRegistroNuevo(true);
      setIsUpdateModalOpen(false);
      toast.error('Error al cargar el perfil seleccionado');
    } finally {
      if (vigente()) setLoadingPerfilDetalle(false);
    }
  };


  useEffect(() => {
    void fetchCatalogos();
  }, []);


  // Catalogos (representantes/sociedades/direcciones) en vivo; el perfil solo se recarga si no hay edicion abierta.
  useCorporativoRealtime(async (evento) => {
    const vigente = lecturaPerfil.actual();
    await fetchCatalogos();
    if (vigente() && evento.scopes.includes('perfil') && !isUpdateModalOpen && user) await fetchPerfil();
  }, ['representantes', 'sociedades', 'perfil']);





  useEffect(() => {
    if (!user) { lecturaPerfil.invalidar(); return; }
    void fetchPerfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recargar solo al cambiar scope JWT
  }, [
    user,
    user?.auth?.tenantScope?.tenantCorporativoId,
    user?.auth?.tenantScope?.tenantGlobalId,
    user?.auth?.tenantScope?.tenantSuperAdminId,
  ]);


  useEffect(() => {
    if (!isUpdateModalOpen || !user) return;
    void fetchPerfil();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUpdateModalOpen]);


  useEffect(() => {
    const id = selectedPerfilScopeId;
    if (!id || id === PERFIL_CORPORATIVO_NUEVO_ID || perfil || loading || loadingPerfilDetalle) return;
    void handleCambioPerfilScope(id, 'vista');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cargar detalle si el select quedó con id sin perfil
  }, [selectedPerfilScopeId, perfil, loading, loadingPerfilDetalle]);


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
    } catch (err: any) {
      console.error('Error registrando perfil:', err);
      toast.error(err.message || 'Error al registrar');
    } finally {
      setSubmitting(false);
    }
  };


  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loadingPerfilDetalle || loadingPerfilesScope || !perfilId || perfilId !== selectedPerfilScopeId) {
      toast.error('No se encontro el ID del perfil');
      return;
    }

    setUpdating(true);

    try {
      await putConfiguracionParametrizacionActualizarCorporativoPerfil(perfilId, updateForm);

      toast.success('Informacion actualizada');
      setIsUpdateModalOpen(false);
      await fetchPerfil();
    } catch (err: any) {
      console.error('Error actualizando perfil:', err);
      toast.error(err.message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };


  const getTipoSociedadDisplay = (tipoSociedad: any) => {
    if (!tipoSociedad) return '-';

    const nombre = tipoSociedad.nombre_sociedad || '';
    const sigla = tipoSociedad.tipo_sociedad?.tipo_sociedad || '';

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
