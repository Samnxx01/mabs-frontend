// Estado y acciones de la pestaña "Enviar factura de prueba".
import { useState } from 'react';
import { enviarFacturaPrueba, consultarEstadoZip, type DianEnvioPruebaPayload, type DianEnvioResponse, type DianZipEstadoResponse } from '@/app/services/dianService';
import { PAYLOAD_INICIAL } from '../../../hooks/qrScannerModalTipos';

/** Envío de la factura de prueba a la DIAN y consulta del estado del ZIP. */
export function useTabEnviarPrueba() {
  const [payload, setPayload] = useState(JSON.stringify(PAYLOAD_INICIAL, null, 2));
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianEnvioResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [zipKey, setZipKey] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipResultado, setZipResultado] = useState<DianZipEstadoResponse | null>(null);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleEnviar = async () => {
    setError(null);
    setResultado(null);
    setZipKey(null);
    setZipResultado(null);

    let parsed: DianEnvioPruebaPayload;
    try {
      parsed = JSON.parse(payload) as DianEnvioPruebaPayload;
    } catch {
      setError('El JSON del payload no es válido. Corrígelo antes de enviar.');
      return;
    }

    setLoading(true);
    try {
      const res = await enviarFacturaPrueba(parsed);
      setResultado(res);
      if (res.data?.zipKey) {
        setZipKey(res.data.zipKey);
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error al enviar la factura a DIAN');
    } finally {
      setLoading(false);
    }
  };

  const handleConsultarZip = async () => {
    if (!zipKey) return;
    setZipLoading(true);
    setZipError(null);
    try {
      const res = await consultarEstadoZip(zipKey);
      setZipResultado(res);
    } catch (err: unknown) {
      setZipError((err as Error)?.message || 'Error al consultar el estado del ZIP');
    } finally {
      setZipLoading(false);
    }
  };

  const handleReset = () => {
    setPayload(JSON.stringify(PAYLOAD_INICIAL, null, 2));
    setResultado(null);
    setError(null);
    setZipKey(null);
    setZipResultado(null);
  };

  return {
    payload,
    setPayload,
    loading,
    resultado,
    error,
    zipKey,
    zipLoading,
    zipResultado,
    zipError,
    handleEnviar,
    handleConsultarZip,
    handleReset,
  };
}
