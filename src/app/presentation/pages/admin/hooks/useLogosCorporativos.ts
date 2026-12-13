import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { format, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuth } from '@/app/providers/AuthProvider';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { invalidateSplashLogoCache } from '@/app/services/splashLogoService';
import { LOGO_DIMENSION_MAX, LOGO_DIMENSION_MIN, normalizeLogoDimensiones, type LogoBreakpointDims, type LogoDimensiones, type LogoNavbarTipo } from '@/app/utils/logoDimensiones';
import { getConfigParametrizacionListarLogosCoporativa, getParametrizacionListarTenantglobalLogosDestino, getConfigParametrizacionListarLogosCoporativa2, putConfigParametrizacionActivarLogosCoporativa, deleteConfigParametrizacionEliminarLogosCoporativa, deleteConfigParametrizacionEliminarLogosCoporativa2, putConfigParametrizacionDesactivarLogosCoporativa, putConfigParametrizacionDesactivarLogosCoporativa2, putConfigParametrizacionPublicoLogosCoporativa, putConfigParametrizacionDimensionesLogosCoporativa, postConfigParametrizacionGuardarLogosCoporativa } from '@/app/services/admin/logosCorporativosService';
import { DIMENSION_FIELDS, BREAKPOINT_FIELDS, ITEMS_PER_PAGE, TenantOption, getReadableErrorMessage, getLogoId, notifyCorporateLogoUpdated, type LogoRegistro, type LogosRespuesta, type LogoSeleccionado } from './logosCorporativosTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de LogosCorporativos. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useLogosCorporativos() {
  const { user } = useAuth();

  const tenantScope = user?.auth?.tenantScope || {};

  const normalizedRole = String(user?.role || user?.rol || '').toUpperCase();

  const isTenantSuperAdmin =
    (!!tenantScope?.tenantSuperAdminId && !tenantScope?.tenantGlobalId) ||
    normalizedRole === 'DIOS' ||
    normalizedRole === 'DESAROLLADOR';

  const isTenantGlobal = !!tenantScope?.tenantGlobalId;


  const [data, setData] = useState<LogosRespuesta | null>(null);

  const [loading, setLoading] = useState(true);

  const [viewLoading, setViewLoading] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [updatingPublicoId, setUpdatingPublicoId] = useState<string | null>(null);

  const [dimsDraft, setDimsDraft] = useState<LogoDimensiones>(() => normalizeLogoDimensiones());

  const [savingDims, setSavingDims] = useState(false);

  const [dimsLogo, setDimsLogo] = useState<{ id: string; nombre: string } | null>(null);

  const [file, setFile] = useState<File | null>(null);


  const [tenantOptions, setTenantOptions] = useState<TenantOption[]>([]);

  const [selectedPerfilCorporativoId, setSelectedPerfilCorporativoId] = useState<string>('');

  const [loadingTenantOptions, setLoadingTenantOptions] = useState(false);

  const [destinoLogoMeta, setDestinoLogoMeta] = useState<{
    modoParametrizacion?: string;
    sinJerarquiaCorporativoEnCounters?: boolean;
    corporativoSeResuelveEnServidor?: boolean;
  } | null>(null);


  const [isListModalOpen, setIsListModalOpen] = useState(false);

  const [selectedLogo, setSelectedLogo] = useState<LogoSeleccionado | null>(null);

  const [currentPage, setCurrentPage] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);


  const canDeactivateLogo = (logo: LogoRegistro | null | undefined) => !!logo?.estadoActivo && isTenantGlobal && !isTenantSuperAdmin;

  const canDeleteLogo = () => isTenantSuperAdmin;


  /** Cuenta las lecturas visibles para descartar una recarga en vivo que haya quedado atrasada. */
  const lecturaLogos = useRef(0);

  const consultaDestino = (): string => (isTenantSuperAdmin && selectedPerfilCorporativoId
    ? `?perfilCorporativoId=${encodeURIComponent(selectedPerfilCorporativoId)}`
    : '');

  /** Lee los logos del destino; quien la invoque decide si marca `loading` antes. */
  const leerLogos = (): Promise<void> => {
    lecturaLogos.current += 1;
    const query = consultaDestino();
    return getConfigParametrizacionListarLogosCoporativa(query)
      .then((res) => { setData(res); })
      .catch((err: unknown) => {
        console.error('Error cargando logos:', err);
        toast.error(getReadableErrorMessage(err, 'No pudimos cargar los logos. Intenta nuevamente.'));
      })
      .finally(() => { setLoading(false); });
  };

  /** Recarga marcando `loading` (acciones). */
  const fetchLogos = (): Promise<void> => {
    setLoading(true);
    return leerLogos();
  };


  // Al cambiar el destino: marca la carga durante el render (`loading` ya nace en true al montar).
  useAjustarAlCambiar([selectedPerfilCorporativoId, isTenantSuperAdmin], () => setLoading(true));
  useEffect(() => {
    void leerLogos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPerfilCorporativoId, isTenantSuperAdmin]);

  // Cambios hechos desde otra pestaña o por otro administrador: la lista se relee sin indicador de carga.
  useContenidoPublicoEnVivo('logos-corporativos', () => {
    const lectura = lecturaLogos.current;
    void getConfigParametrizacionListarLogosCoporativa(consultaDestino())
      .then((res) => { if (lectura === lecturaLogos.current) setData(res); })
      .catch(() => undefined);
  });


  useEffect(() => {
    let active = true;

    const fetchTenantOptions = async () => {
      if (!isTenantSuperAdmin) {
        setTenantOptions([]);
        setLoadingTenantOptions(false);
        return;
      }

      setLoadingTenantOptions(true);
      try {
        const res = await getParametrizacionListarTenantglobalLogosDestino();

        if (!active) return;

        setDestinoLogoMeta(res?.meta && typeof res.meta === 'object' ? res.meta : null);

        const raw = Array.isArray(res?.data) ? res.data : [];
        const mapped: TenantOption[] = raw
          .map((item: Record<string, unknown>) => {
            const id = String(item?.perfilCorporativoId || item?.id || item?._id || '').trim();
            const razonSocial = String(item?.razonSocial || '').trim();
            const label = String(item?.label || razonSocial || id).trim();
            const estadoPerfilCorporativo = String(item?.estadoPerfilCorporativo || '').trim();
            return id ? { id, label, razonSocial, estadoPerfilCorporativo } : null;
          })
          .filter(Boolean) as TenantOption[];

        setTenantOptions(mapped);
      } catch (error) {
        console.error('Error cargando opciones de tenant destino:', error);
        if (!active) return;
        setTenantOptions([]);
        setDestinoLogoMeta(null);
      } finally {
        if (active) setLoadingTenantOptions(false);
      }
    };

    fetchTenantOptions();
    return () => {
      active = false;
    };
  }, [isTenantSuperAdmin]);


  const handleViewLogo = async (id: string) => {
    if (!id) {
      toast.error('No fue posible identificar el logo seleccionado. Recarga la página e intenta nuevamente.');
      return;
    }
    setViewLoading(id);
    try {
      const res = await getConfigParametrizacionListarLogosCoporativa2(id);

      if (res?.ok && res?.logo?.base64) {
        const dataUri = `data:${res.logo.mimetype};base64,${res.logo.base64}`;
        setDimsDraft(normalizeLogoDimensiones(res.logo.dimensiones));
        setSelectedLogo({
          id: getLogoId(res.logo) || id,
          url: dataUri,
          nombre: res.logo.nombre,
          mimetype: res.logo.mimetype,
          estadoActivo: !!res.logo.estadoActivo,
          estadoPublico: !!res.logo.estadoPublico
        });
      } else {
        toast.error('No pudimos cargar la imagen del logo.');
      }
    } catch (error) {
      console.error('Error al visualizar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos abrir el logo. Intenta nuevamente.'));
    } finally {
      setViewLoading(null);
    }
  };


  const handleSetActiveLogo = async () => {
    if (!selectedLogo?.id) return;
    setSubmitting(true);
    try {
      const res = await putConfigParametrizacionActivarLogosCoporativa(selectedLogo);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo activar el logo');
        return;
      }

      toast.success('Logo activado correctamente.');
      notifyCorporateLogoUpdated();
      setSelectedLogo((prev) => (prev ? { ...prev, estadoActivo: true } : prev));
      await fetchLogos();
    } catch (error) {
      console.error('Error al activar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos activar el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  /** Descarga el logo abierto tal como está guardado (el visor ya lo tiene en memoria como data URI). */
  const handleDownloadLogo = () => {
    if (!selectedLogo?.url) return;
    const extension = String(selectedLogo.mimetype || '').split('/')[1]?.split('+')[0]?.toLowerCase() || 'png';
    const base = String(selectedLogo.nombre || 'logo').trim().replace(/[\\/:*?"<>|]+/g, '_') || 'logo';
    const nombreArchivo = /\.[a-z0-9]{2,5}$/i.test(base) ? base : `${base}.${extension}`;
    const enlace = document.createElement('a');
    enlace.href = selectedLogo.url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
  };


  const handleDeleteLogo = async () => {
    if (!selectedLogo?.id || !isTenantSuperAdmin) return;
    setSubmitting(true);
    try {
      const res = await deleteConfigParametrizacionEliminarLogosCoporativa(selectedLogo);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo eliminar el logo');
        return;
      }

      toast.success('Logo eliminado correctamente.');
      notifyCorporateLogoUpdated();
      setSelectedLogo(null);
      await fetchLogos();
    } catch (error) {
      console.error('Error al eliminar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos eliminar el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  const handleDeleteLogoById = async (logoId: string) => {
    if (!logoId || !isTenantSuperAdmin) return;
    setSubmitting(true);
    try {
      const res = await deleteConfigParametrizacionEliminarLogosCoporativa2(logoId);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo eliminar el logo');
        return;
      }

      toast.success('Logo eliminado correctamente.');
      notifyCorporateLogoUpdated();
      if (selectedLogo?.id === logoId) setSelectedLogo(null);
      await fetchLogos();
    } catch (error) {
      console.error('Error al eliminar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos eliminar el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  const handleDeactivateLogo = async () => {
    if (!selectedLogo?.id || !isTenantGlobal || isTenantSuperAdmin) return;
    setSubmitting(true);
    try {
      const res = await putConfigParametrizacionDesactivarLogosCoporativa(selectedLogo);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo desactivar el logo');
        return;
      }

      toast.success('Logo desactivado correctamente.');
      setSelectedLogo((prev) => (prev ? { ...prev, estadoActivo: false } : prev));
      await fetchLogos();
    } catch (error) {
      console.error('Error al desactivar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos desactivar el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  const handleDeactivateLogoById = async (logoId: string) => {
    if (!logoId || !isTenantGlobal || isTenantSuperAdmin) return;
    setSubmitting(true);
    try {
      const res = await putConfigParametrizacionDesactivarLogosCoporativa2(logoId);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo desactivar el logo');
        return;
      }

      toast.success('Logo desactivado correctamente.');
      if (selectedLogo?.id === logoId) {
        setSelectedLogo((prev) => (prev ? { ...prev, estadoActivo: false } : prev));
      }
      await fetchLogos();
    } catch (error) {
      console.error('Error al desactivar logo:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos desactivar el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  const handleToggleEstadoPublico = async (logoId: string, nextValue: boolean) => {
    if (!logoId) {
      toast.error('No fue posible identificar el logo seleccionado. Recarga la página e intenta nuevamente.');
      return;
    }
    setUpdatingPublicoId(logoId);
    try {
      const res = await putConfigParametrizacionPublicoLogosCoporativa(logoId, nextValue);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudo actualizar el estado publico');
        return;
      }

      setData((prev) => ({
        ...prev,
        logos: Array.isArray(prev?.logos)
          ? prev.logos.map((logo) => {
              const currentId = logo._id || logo.id;
              return currentId === logoId ? { ...logo, estadoPublico: nextValue } : logo;
            })
          : prev?.logos
      }));
      if (selectedLogo?.id === logoId) {
        setSelectedLogo((prev) => (prev ? { ...prev, estadoPublico: nextValue } : prev));
      }
      toast.success(nextValue ? 'Logo publicado correctamente.' : 'Logo marcado como no publico.');
      notifyCorporateLogoUpdated();
    } catch (error) {
      console.error('Error al actualizar estado publico:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos cambiar el estado publico del logo.'));
    } finally {
      setUpdatingPublicoId(null);
    }
  };


  const openDimensionesDialog = (logo: LogoRegistro) => {
    const id = getLogoId(logo);
    if (!id) {
      toast.error('No fue posible identificar el logo seleccionado. Recarga la página e intenta nuevamente.');
      return;
    }
    setDimsDraft(normalizeLogoDimensiones(logo?.dimensiones));
    setDimsLogo({ id, nombre: logo.nombre_documento || logo.nombre || 'Sin nombre' });
  };


  const handleDimChange = (tipo: LogoNavbarTipo, bp: keyof LogoBreakpointDims, value: string) => {
    setDimsDraft((prev) => ({ ...prev, [tipo]: { ...prev[tipo], [bp]: value === '' ? 0 : Number(value) } }));
  };


  const dimsValid = DIMENSION_FIELDS.every(({ tipo }) =>
    BREAKPOINT_FIELDS.every(({ bp }) => {
      const v = dimsDraft[tipo][bp];
      return Number.isFinite(v) && v >= LOGO_DIMENSION_MIN && v <= LOGO_DIMENSION_MAX;
    })
  );


  const handleSaveDimensiones = async () => {
    if (!dimsLogo?.id || !dimsValid) return;
    setSavingDims(true);
    try {
      const res = await putConfigParametrizacionDimensionesLogosCoporativa(dimsLogo, dimsDraft);

      if (!res?.ok) {
        toast.error(res?.msg || 'No se pudieron guardar las dimensiones');
        return;
      }

      toast.success('Dimensiones guardadas correctamente.');
      invalidateSplashLogoCache();
      notifyCorporateLogoUpdated();
      setDimsLogo(null);
      await fetchLogos();
    } catch (error) {
      console.error('Error al guardar dimensiones:', error);
      toast.error(getReadableErrorMessage(error, 'No pudimos guardar las dimensiones del logo.'));
    } finally {
      setSavingDims(false);
    }
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Selecciona una imagen');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('archivo', file);
      if (isTenantSuperAdmin && selectedPerfilCorporativoId) {
        formData.append('perfilCorporativoId', selectedPerfilCorporativoId);
      }

      await postConfigParametrizacionGuardarLogosCoporativa(formData);

      toast.success('Logo subido correctamente');
      notifyCorporateLogoUpdated();
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchLogos();
    } catch (err: unknown) {
      console.error('Error al subir logo:', err);
      toast.error(getReadableErrorMessage(err, 'No pudimos subir el logo. Intenta nuevamente.'));
    } finally {
      setSubmitting(false);
    }
  };


  const getFileExtension = (mimetype?: string) => mimetype?.split('/')[1]?.toUpperCase() || 'IMG';

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = parseISO(dateString);
    return isValid(date) ? format(date, "d 'de' MMMM, yyyy", { locale: es }) : '-';
  };


  const logosList = useMemo<LogoRegistro[]>(() => (Array.isArray(data?.logos) ? data.logos : []), [data]);

  const ultimosLogos = logosList.slice(0, 4);

  const totalPages = Math.ceil(logosList.length / ITEMS_PER_PAGE);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const logosPaginados = logosList.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return {
    isTenantSuperAdmin,
    isTenantGlobal,
    fileInputRef,
    canDeactivateLogo,
    canDeleteLogo,
    handleViewLogo,
    handleSetActiveLogo,
    handleDownloadLogo,
    handleDeleteLogo,
    handleDeleteLogoById,
    handleDeactivateLogo,
    handleDeactivateLogoById,
    handleToggleEstadoPublico,
    openDimensionesDialog,
    handleDimChange,
    dimsValid,
    handleSaveDimensiones,
    handleFileChange,
    handleSubmit,
    getFileExtension,
    formatDate,
    logosList,
    ultimosLogos,
    totalPages,
    logosPaginados,
    loading,
    viewLoading,
    submitting,
    updatingPublicoId,
    dimsDraft,
    savingDims,
    dimsLogo,
    setDimsLogo,
    file,
    tenantOptions,
    selectedPerfilCorporativoId,
    setSelectedPerfilCorporativoId,
    loadingTenantOptions,
    destinoLogoMeta,
    isListModalOpen,
    setIsListModalOpen,
    selectedLogo,
    setSelectedLogo,
    currentPage,
    setCurrentPage,
  };
}
