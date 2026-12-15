import { useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { listarTrazabilidadTenant, listarTrazabilidadPorFactura, listarTrazabilidadPorCufe, reenviarTransmisionDian, eventosReintentables, type DianTrazabilidadEvento } from '@/app/services/dianService';
import { ModoBusquedaTrazabilidad } from '../../../DianConsultaPartes';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { notificarError } from '@/app/hooks/compras/useToastError';

/** Última búsqueda ejecutada: es la que se repite cuando la DIAN cambia un estado. */
interface BusquedaAplicada {
  modo: ModoBusquedaTrazabilidad;
  valor: string;
}

/** Consulta la trazabilidad según el tipo de búsqueda. */
const consultarTrazabilidad = ({ modo, valor }: BusquedaAplicada) => {
  if (modo === 'factura') return listarTrazabilidadPorFactura(valor);
  if (modo === 'cufe') return listarTrazabilidadPorCufe(valor);
  return listarTrazabilidadTenant(valor !== 'TODOS' ? { tipoEvento: valor } : {});
};

/**
 * Estado, efectos y acciones de TabTrazabilidad. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTabTrazabilidad() {
  const [modo, setModo] = useState<ModoBusquedaTrazabilidad>('factura');

  const [electronicInvoiceId, setElectronicInvoiceId] = useState('');

  const [cufe, setCufe] = useState('');

  const [tipoEventoFiltro, setTipoEventoFiltro] = useState<string>('TODOS');

  const [loading, setLoading] = useState(false);

  const [eventos, setEventos] = useState<DianTrazabilidadEvento[] | null>(null);

  const [error, setErrorBase] = useState<string | null>(null);
  /** El error se pinta en el recuadro y también sale como toast. */
  const setError = (mensaje: string | null) => {
    setErrorBase(mensaje);
    if (mensaje) notificarError(mensaje);
  };

  const [reenviando, setReenviando] = useState(false);

  const [reenvioMsg, setReenvioMsg] = useState<string | null>(null);

  /** `iud` del evento cuya factura se está reintentando (un reintento a la vez). */
  const [reintentandoId, setReintentandoId] = useState<string | null>(null);

  const [eventoSeleccionado, setEventoSeleccionado] = useState<DianTrazabilidadEvento | null>(null);


  // No se usa lo que se esté escribiendo en los filtros, solo la búsqueda que produjo la tabla.
  const aplicadaRef = useRef<BusquedaAplicada | null>(null);

  const handleBuscar = async () => {
    setError(null);
    setReenvioMsg(null);
    if (modo === 'factura' && !electronicInvoiceId.trim()) {
      setError('Ingresa el id de la factura electrónica.');
      return;
    }
    if (modo === 'cufe' && !cufe.trim()) {
      setError('Ingresa el CUFE a consultar.');
      return;
    }
    const busqueda: BusquedaAplicada = {
      modo,
      valor: modo === 'factura' ? electronicInvoiceId.trim() : modo === 'cufe' ? cufe.trim() : tipoEventoFiltro,
    };
    aplicadaRef.current = busqueda;
    setLoading(true);
    try {
      const res = await consultarTrazabilidad(busqueda);
      setEventos(res.data);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error consultando la trazabilidad');
    } finally {
      setLoading(false);
    }
  };

  // La DIAN cambió el estado de una transmisión: se repite la búsqueda visible sin indicador de carga.
  useEventoRealtime('dianTransmision', ({ id, reconexion }) => {
    const busqueda = aplicadaRef.current;
    if (!busqueda) return;
    const afecta = reconexion
      || busqueda.modo === 'tenant'
      || (busqueda.modo === 'factura' && busqueda.valor === id)
      || Boolean(eventos?.some((evento) => evento.electronicInvoiceId === id));
    if (!afecta) return;
    consultarTrazabilidad(busqueda)
      .then((res) => { if (busqueda === aplicadaRef.current) setEventos(res.data); })
      .catch(() => { /* se conserva la tabla visible */ });
  });


  const handleReenviar = async () => {
    if (!electronicInvoiceId.trim()) {
      setError('Ingresa el id de la factura electrónica para reenviar.');
      return;
    }
    setReenviando(true);
    setReenvioMsg(null);
    setError(null);
    try {
      const res = await reenviarTransmisionDian(electronicInvoiceId.trim());
      setReenvioMsg(
        res.msg || `Reenvío solicitado. Estado: ${res.data?.transmission?.status || 'PENDING'}.`,
      );
      await handleBuscar();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error solicitando el reenvío a la DIAN');
    } finally {
      setReenviando(false);
    }
  };

  const reintentables = useMemo(() => eventosReintentables(eventos ?? []), [eventos]);

  /** Reintenta el envío de la factura del evento fallido (la transmisión real corre de forma asíncrona en el backend). */
  const handleReintentar = async (evento: DianTrazabilidadEvento) => {
    const facturaId = evento.electronicInvoiceId;
    if (!facturaId) return;
    setReintentandoId(evento.iud);
    try {
      const res = await reenviarTransmisionDian(facturaId);
      toast.success(res.msg || `Reintento solicitado para ${evento.invoiceNumber || 'la factura'}.`);
      const busqueda = aplicadaRef.current;
      if (busqueda) setEventos((await consultarTrazabilidad(busqueda)).data);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error solicitando el reintento a la DIAN');
    } finally {
      setReintentandoId(null);
    }
  };

  return {
    handleBuscar,
    handleReintentar,
    reintentables,
    reintentandoId,
    handleReenviar,
    modo,
    setModo,
    electronicInvoiceId,
    setElectronicInvoiceId,
    cufe,
    setCufe,
    tipoEventoFiltro,
    setTipoEventoFiltro,
    loading,
    eventos,
    error,
    reenviando,
    reenvioMsg,
    eventoSeleccionado,
    setEventoSeleccionado,
  };
}
