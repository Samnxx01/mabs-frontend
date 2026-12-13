import { useCallback, useEffect, useMemo, useState } from 'react';
import { type PublicidadForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { type PublicidadPreviewTarget } from '@/app/presentation/components/admin/PublicidadPreviewDialog';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { obtenerTiposPublicidad, listarEtiquetasPublicidad, type TipoPublicidad } from '@/app/services/contenidoDestacadoService';
import { emptyForm } from './publicidadPanelTipos';
import { useListadoPublicidad } from './publicidad/useListadoPublicidad';
import { useOrdenSugerido } from './publicidad/useOrdenSugerido';
import { useOpcionesPublicidad } from './publicidad/useOpcionesPublicidad';
import { useCamposPublicidad } from './publicidad/useCamposPublicidad';
import { useAccionesPublicidad } from './publicidad/useAccionesPublicidad';

/**
 * Estado, efectos y acciones de PublicidadPanel. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 * Compone los hooks de `publicidad/`; el orden de llamada conserva el orden de los efectos.
 */
export function usePublicidadPanel() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState<PublicidadForm>(emptyForm);
  const [previewTarget, setPreviewTarget] = useState<PublicidadPreviewTarget | null>(null);
  const [tiposPublicidad, setTiposPublicidad] = useState<TipoPublicidad[]>([]);
  const [etiquetasServidor, setEtiquetasServidor] = useState<string[]>([]);
  /** Evita sobrescribir el orden cuando el usuario lo escribe a mano. */
  const [prioridadTocada, setPrioridadTocada] = useState(false);
  const [tiposDialogAbierto, setTiposDialogAbierto] = useState(false);
  /** Modal del formulario de alta/edición (incluye el carrusel y sus diapositivas). */
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  /** Vista previa del home (carrusel + widgets) con acceso directo a editar cada registro. */
  const [homePreviewAbierto, setHomePreviewAbierto] = useState(false);
  /** true cuando el usuario escribe una etiqueta nueva en vez de reutilizar una existente. */
  const [etiquetaNueva, setEtiquetaNueva] = useState(false);
  /** Id del registro en edición: vacío significa alta nueva. */
  const [editandoId, setEditandoId] = useState('');
  /** Imágenes que ya tiene el registro en edición, para saber qué se reemplaza. */
  const [imagenesActuales, setImagenesActuales] = useState<string[]>([]);

  // Nombre visible del tipo; si el catálogo aún no cargó se muestra el código.
  const etiquetaDeTipo = useCallback(
    (codigo?: string): string =>
      tiposPublicidad.find((tipo) => tipo.codigo === codigo)?.nombre || codigo || 'Sin tipo',
    [tiposPublicidad]
  );

  const rutaHome = getGovernedPublicHomePath();

  const { data, loading, fetchData } = useListadoPublicidad(setError);

  const activeCount = useMemo(() => data.filter((pub) => pub.estado === true).length, [data]);

  /**
   * Etiquetas disponibles: las del servidor más las de los registros cargados,
   * para que el selector refleje siempre todas las que existen.
   */
  const etiquetasExistentes = useMemo(() => {
    const delListado = data.map((pub) => String(pub.etiqueta || '').trim()).filter(Boolean);
    return [...new Set([...etiquetasServidor, ...delListado])].sort();
  }, [data, etiquetasServidor]);

  useOrdenSugerido({ data, form, setForm, editandoId, prioridadTocada });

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

  const opciones = useOpcionesPublicidad(form, setForm);

  const campos = useCamposPublicidad({
    form, setForm, setSuccess, setError, setPrioridadTocada,
    currentFormRoutes: opciones.currentFormRoutes,
    securityRoutes: opciones.securityRoutes,
  });

  const acciones = useAccionesPublicidad({
    form, setForm, editandoId, setEditandoId, setImagenesActuales, setEtiquetaNueva, setPrioridadTocada, setFormularioAbierto,
    etiquetasExistentes, setEtiquetasServidor, setError, setSuccess, fetchData,
  });

  return {
    ...opciones,
    ...campos,
    ...acciones,
    etiquetaDeTipo,
    rutaHome,
    activeCount,
    etiquetasExistentes,
    fetchData,
    data,
    loading,
    error,
    success,
    setSuccess,
    form,
    setForm,
    previewTarget,
    setPreviewTarget,
    tiposPublicidad,
    setTiposPublicidad,
    tiposDialogAbierto,
    setTiposDialogAbierto,
    formularioAbierto,
    homePreviewAbierto,
    setHomePreviewAbierto,
    etiquetaNueva,
    setEtiquetaNueva,
    editandoId,
    imagenesActuales,
  };
}

/** Forma del estado y acciones que devuelve `usePublicidadPanel` (la usan los componentes de sección). */
export type PublicidadPanelEstado = ReturnType<typeof usePublicidadPanel>;
