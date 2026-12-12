import { useCallback, useEffect, useState } from 'react';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { toast } from 'react-toastify';
import metodoPagoService, { type MetodoPagoCatalogo, type MetodoPagoPadre } from '@/app/services/metodoPagoService';
import { PadreDraft, PADRE_DRAFT_INICIAL, errorMessage, MetodosPagoParametrizacionProps } from './metodosPagoParametrizacionTipos';

/**
 * Estado, efectos y acciones de MetodosPagoParametrizacion. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useMetodosPagoParametrizacion(props: MetodosPagoParametrizacionProps) {
  const { onMetodosActualizados } = props;

  const [alcanceOpen, setAlcanceOpen] = useState(false);

  const [metodos, setMetodos] = useState<MetodoPagoCatalogo[]>([]);

  const [padres, setPadres] = useState<MetodoPagoPadre[]>([]);

  const [padreSeleccionado, setPadreSeleccionado] = useState<MetodoPagoPadre | null>(null);

  const [modalPadreOpen, setModalPadreOpen] = useState(false);

  const [guardandoPadre, setGuardandoPadre] = useState(false);

  const [padreEditandoId, setPadreEditandoId] = useState<string | null>(null);

  const [padreDraft, setPadreDraft] = useState<PadreDraft>(PADRE_DRAFT_INICIAL);

  const [loading, setLoading] = useState(true);

  const [submodalOpen, setSubmodalOpen] = useState(false);

  const [registroEditar, setRegistroEditar] = useState<MetodoPagoCatalogo | null>(null);

  const [registroVer, setRegistroVer] = useState<MetodoPagoCatalogo | null>(null);

  const [listadoCatalogosOpen, setListadoCatalogosOpen] = useState(false);

  const [catalogoDianOpen, setCatalogoDianOpen] = useState(false);

  const [catalogoBancosOpen, setCatalogoBancosOpen] = useState(false);

  /** Lee métodos y padres; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback(async (): Promise<void> => {
    try {
      const dataPadres = await metodoPagoService.listarPadres();
      setPadres(dataPadres);
      const padreActual = dataPadres[0];
      setPadreSeleccionado(padreActual || null);
      setMetodos(await metodoPagoService.listarAdmin());
    } catch (error) {
      console.error('Error cargando métodos de pago:', error);
      toast.error(errorMessage(error, 'No se pudieron cargar los métodos de pago.'));
    } finally {
      setLoading(false);
    }
  }, []);

  /** Recarga marcando `loading` (tiempo real y acciones del usuario). */
  const cargar = useCallback(async (): Promise<void> => {
    setLoading(true);
    await leer();
  }, [leer]);

  useParametrizacionRealtime(['metodos-pago'], () => cargar());

  const seleccionarPadre = async (padre: MetodoPagoPadre): Promise<void> => {
    setPadreSeleccionado(padre);
  };


  const guardarPadre = async (): Promise<void> => {
    if (!padreDraft.nombreMetodoPago.trim()) {
      toast.error('El nombre del método de pago es obligatorio.');
      return;
    }
    if (!padreDraft.catalogoMetodoCodigo) {
      toast.error('Primero seleccione un registro del catálogo de métodos.');
      return;
    }
    if (!padreDraft.pasarelaPago.trim()) {
      toast.error('El alcance de la pasarela de pago es obligatorio.');
      return;
    }
    if (padreDraft.aplicaA.length === 0) {
      toast.error('Seleccione al menos un uso: membresía o productos.');
      return;
    }
    try {
      setGuardandoPadre(true);
      const payload = {
        aplicaA: padreDraft.aplicaA,
        codigo: padreDraft.codigo.trim() || undefined,
        nombreMetodoPago: padreDraft.nombreMetodoPago.trim(),
        descripcion: padreDraft.descripcion.trim(),
        catalogoMetodoCodigo: padreDraft.catalogoMetodoCodigo,
        pasarelaPago: padreDraft.pasarelaPago.trim(),
        estado: true,
      };
      const { msg } = padreEditandoId
        ? await metodoPagoService.actualizarPadre(padreEditandoId, payload)
        : await metodoPagoService.crearPadre(payload);
      toast.success(msg || (padreEditandoId ? 'Método de pago actualizado.' : 'Método de pago creado.'));
      setModalPadreOpen(false);
      setPadreDraft(PADRE_DRAFT_INICIAL);
      setPadreEditandoId(null);
      await cargar();
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo crear el método de pago.'));
    } finally {
      setGuardandoPadre(false);
    }
  };


  const desactivarPadre = async (padre: MetodoPagoPadre): Promise<void> => {
    const id = padre.iud || padre._id;
    if (!id || !window.confirm(`¿Desactivar el método "${padre.nombreMetodoPago}"?`)) return;
    try {
      const { msg } = await metodoPagoService.eliminarPadre(id);
      toast.success(msg || 'Método desactivado.');
      await cargar();
    } catch (error) { toast.error(errorMessage(error, 'No se pudo desactivar el método.')); }
  };


  // Carga inicial: `loading` ya nace en true.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    void leer();
  }, [leer]);


  const handleGuardada = (): void => {
    void cargar();
    onMetodosActualizados?.();
  };


  const eliminarMetodo = async (metodo: MetodoPagoCatalogo): Promise<void> => {
    if (metodo.puedeEditar === false) { toast.info('El catalogo compartido conserva los permisos de su propietario.'); return; }
    if (metodo.esSistema) {
      toast.error(`El método "${metodo.codigo}" es del sistema. Desactívelo en lugar de eliminarlo.`);
      return;
    }
    if (!window.confirm(`¿Eliminar el método "${metodo.codigo}"?`)) return;

    try {
      const { msg } = await metodoPagoService.eliminar(metodo.codigo);
      toast.success(msg || `Método "${metodo.codigo}" eliminado.`);
      handleGuardada();
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo eliminar el método de pago.'));
    }
  };

  return {
    cargar,
    seleccionarPadre,
    guardarPadre,
    desactivarPadre,
    handleGuardada,
    eliminarMetodo,
    alcanceOpen,
    setAlcanceOpen,
    metodos,
    padres,
    padreSeleccionado,
    modalPadreOpen,
    setModalPadreOpen,
    guardandoPadre,
    padreEditandoId,
    setPadreEditandoId,
    padreDraft,
    setPadreDraft,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    registroVer,
    setRegistroVer,
    listadoCatalogosOpen,
    setListadoCatalogosOpen,
    catalogoDianOpen,
    setCatalogoDianOpen,
    catalogoBancosOpen,
    setCatalogoBancosOpen,
  };
}
