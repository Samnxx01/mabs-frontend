import { useState } from 'react';
import { listarTrazabilidadTenant, listarTrazabilidadPorFactura, listarTrazabilidadPorCufe, reenviarTransmisionDian, type DianTrazabilidadEvento } from '@/app/services/dianService';
import { ModoBusquedaTrazabilidad } from '../../../DianConsultaPartes';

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

  const [error, setError] = useState<string | null>(null);

  const [reenviando, setReenviando] = useState(false);

  const [reenvioMsg, setReenvioMsg] = useState<string | null>(null);

  const [eventoSeleccionado, setEventoSeleccionado] = useState<DianTrazabilidadEvento | null>(null);


  const handleBuscar = async () => {
    setError(null);
    setReenvioMsg(null);
    setLoading(true);
    try {
      let res;
      if (modo === 'factura') {
        if (!electronicInvoiceId.trim()) {
          setError('Ingresa el id de la factura electrónica.');
          setLoading(false);
          return;
        }
        res = await listarTrazabilidadPorFactura(electronicInvoiceId.trim());
      } else if (modo === 'cufe') {
        if (!cufe.trim()) {
          setError('Ingresa el CUFE a consultar.');
          setLoading(false);
          return;
        }
        res = await listarTrazabilidadPorCufe(cufe.trim());
      } else {
        res = await listarTrazabilidadTenant(
          tipoEventoFiltro !== 'TODOS' ? { tipoEvento: tipoEventoFiltro } : {},
        );
      }
      setEventos(res.data);
    } catch (err: any) {
      setError(err?.message || 'Error consultando la trazabilidad');
    } finally {
      setLoading(false);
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
    } catch (err: any) {
      setError(err?.message || 'Error solicitando el reenvío a la DIAN');
    } finally {
      setReenviando(false);
    }
  };

  return {
    handleBuscar,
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
