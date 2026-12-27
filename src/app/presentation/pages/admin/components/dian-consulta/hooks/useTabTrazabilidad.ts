import { useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { descargarArchivoTrazabilidad, listarTrazabilidadTenant, listarTrazabilidadPorFactura, listarTrazabilidadPorCufe, reenviarTransmisionDian, eventosReintentables, type DianTrazabilidadEvento } from '@/app/services/dianService';
import { ModoBusquedaTrazabilidad } from '../../../DianConsultaPartes';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { notificarError } from '@/app/hooks/compras/useToastError';

/** Última búsqueda ejecutada: es la que se repite cuando la DIAN cambia un estado. */
interface BusquedaAplicada {
  modo: ModoBusquedaTrazabilidad;
  valor: string;
  pagina: number;
  tamano: number;
}

/** Consulta la trazabilidad según el tipo de búsqueda. */
const consultarTrazabilidad = ({ modo, valor, pagina, tamano }: BusquedaAplicada) => {
  // Una fila adicional permite saber si hay siguiente sin contar toda la colecci?n.
  const paginacion = { limit: tamano + 1, skip: (pagina - 1) * tamano };
  if (modo === 'factura') return listarTrazabilidadPorFactura(valor, paginacion);
  if (modo === 'cufe') return listarTrazabilidadPorCufe(valor, paginacion);
  return listarTrazabilidadTenant({ ...paginacion, ...(valor !== 'TODOS' ? { tipoEvento: valor } : {}) });
};

/**
 * Estado, efectos y acciones de TabTrazabilidad. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTabTrazabilidad() {
  const [descargandoId, setDescargandoId] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(10);
  const [cambiandoPagina, setCambiandoPagina] = useState(false);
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

  /** Modal del historial: se abre con cada búsqueda que responde y se puede reabrir sin volver a consultar. */
  const [historialAbierto, setHistorialAbierto] = useState(false);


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
      pagina: 1,
      tamano,
      valor: modo === 'factura' ? electronicInvoiceId.trim() : modo === 'cufe' ? cufe.trim() : tipoEventoFiltro,
    };
    aplicadaRef.current = busqueda;
    setLoading(true);
    try {
      const res = await consultarTrazabilidad(busqueda);
      setEventos(res.data);
      setPagina(1);
      setHistorialAbierto(true);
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


  /** Cambia de página manteniendo los filtros de la b?squeda aplicada. */
  const cambiarPagina = async (nuevaPagina: number, nuevoTamano = tamano) => {
    if (!aplicadaRef.current || cambiandoPagina) return;
    const busqueda = { ...aplicadaRef.current, pagina: nuevaPagina, tamano: nuevoTamano };
    aplicadaRef.current = busqueda;
    setCambiandoPagina(true);
    try {
      const res = await consultarTrazabilidad(busqueda);
      if (aplicadaRef.current !== busqueda) return;
      setEventos(res.data);
      setPagina(nuevaPagina);
      setTamano(nuevoTamano);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error cambiando de página');
    } finally {
      setCambiandoPagina(false);
    }
  };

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
      if (busqueda) {
        const actualizada = await consultarTrazabilidad(busqueda);
        // Si la búsqueda o la página cambiaron mientras tanto, se descarta la respuesta.
        if (busqueda === aplicadaRef.current) setEventos(actualizada.data);
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error solicitando el reintento a la DIAN');
    } finally {
      setReintentandoId(null);
    }
  };

  /** Usa el transporte autenticado y libera la URL temporal al iniciar la descarga. */
  const descargarArchivo = async (evento: DianTrazabilidadEvento, formato: 'xml' | 'zip') => {
    setDescargandoId(evento.iud);
    try {
      const blob = await descargarArchivoTrazabilidad(evento.iud, formato);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = (evento.invoiceNumber || 'factura').replace(/[^a-zA-Z0-9_-]/g, '_') + '.' + formato;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error descargando archivo');
    } finally {
      setDescargandoId(null);
    }
  };

  return {
    descargarArchivo,
    descargandoId,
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
    loading: loading || cambiandoPagina,
    pagina,
    tamano,
    cambiarPagina,
    hayMas: (eventos?.length ?? 0) > tamano,
    eventos: eventos?.slice(0, tamano) ?? null,
    error,
    reenviando,
    reenvioMsg,
    eventoSeleccionado,
    setEventoSeleccionado,
    historialAbierto,
    setHistorialAbierto,
    /** Último fallo de la página visible (los eventos llegan del más reciente al más antiguo). */
    ultimoFallo: eventos?.slice(0, tamano).find((evento) => String(evento.estadoNuevo || '').toUpperCase() === 'FAILED' || evento.tipoEvento === 'ENVIO_FALLIDO') ?? null,
  };
}
