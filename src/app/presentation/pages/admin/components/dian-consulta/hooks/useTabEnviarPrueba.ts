// Estado y acciones de la pestaña "Enviar factura de prueba". Solo orquesta: validar y hablar con la DIAN vive en dianService.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  enviarFacturaPrueba,
  consultarEstadoZip,
  interpretarPayloadPrueba,
  PLAZO_ENVIO_PRUEBA_MS,
  type DianEnvioResponse,
  type DianZipEstadoResponse,
} from '@/app/services/dianService';
import { PAYLOAD_INICIAL } from '../../../hooks/qrScannerModalTipos';
import { notificarError } from '@/app/hooks/compras/useToastError';

const payloadInicialTexto = () => JSON.stringify(PAYLOAD_INICIAL, null, 2);

/** Motivo por el que se cortó una petición en curso (para explicarlo al usuario). */
type MotivoCorte = 'usuario' | 'plazo' | null;

/**
 * Envío de la factura de prueba a la DIAN y consulta del estado del ZIP.
 * Cada petición tiene un plazo y se puede cancelar; al salir de la pestaña se cancela lo pendiente sin tocar el estado.
 */
export function useTabEnviarPrueba() {
  const [payload, setPayload] = useState(payloadInicialTexto);
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianEnvioResponse | null>(null);
  const [error, setErrorBase] = useState<string | null>(null);
  /** El error se pinta en el recuadro y también sale como toast. */
  const setError = (mensaje: string | null) => {
    setErrorBase(mensaje);
    if (mensaje) notificarError(mensaje);
  };

  const [zipKey, setZipKey] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipResultado, setZipResultado] = useState<DianZipEstadoResponse | null>(null);
  const [zipError, setZipErrorBase] = useState<string | null>(null);
  /** El error se pinta en el recuadro y también sale como toast. */
  const setZipError = (mensaje: string | null) => {
    setZipErrorBase(mensaje);
    if (mensaje) notificarError(mensaje);
  };

  const controlRef = useRef<AbortController | null>(null);
  const motivoRef = useRef<MotivoCorte>(null);
  const montadoRef = useRef(true);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      controlRef.current?.abort();
    };
  }, []);

  /** Ejecuta una petición con plazo y cancelación; devuelve null si se cortó (y deja el motivo en `motivoRef`). */
  const conPlazo = useCallback(async <T,>(accion: (signal: AbortSignal) => Promise<T>): Promise<T | null> => {
    controlRef.current?.abort();
    const control = new AbortController();
    controlRef.current = control;
    motivoRef.current = null;
    const temporizador = setTimeout(() => { motivoRef.current = 'plazo'; control.abort(); }, PLAZO_ENVIO_PRUEBA_MS);
    try {
      return await accion(control.signal);
    } catch (err) {
      if (control.signal.aborted) return null;
      throw err;
    } finally {
      clearTimeout(temporizador);
      if (controlRef.current === control) controlRef.current = null;
    }
  }, []);

  const mensajeCorte = (): string | null => {
    if (!montadoRef.current) return null;
    return motivoRef.current === 'plazo'
      ? 'La DIAN tardó más de un minuto en responder. Revisa el estado del envío más tarde o vuelve a intentarlo.'
      : 'Envío cancelado.';
  };

  const handleEnviar = useCallback(async () => {
    setError(null);
    setResultado(null);
    setZipKey(null);
    setZipResultado(null);
    setZipError(null);

    const interpretado = interpretarPayloadPrueba(payload);
    if ('error' in interpretado) {
      setError(interpretado.error);
      return;
    }

    setLoading(true);
    try {
      const res = await conPlazo((signal) => enviarFacturaPrueba(interpretado.payload, { signal }));
      if (!montadoRef.current) return;
      if (!res) { setError(mensajeCorte()); return; }
      setResultado(res);
      if (res.data?.zipKey) setZipKey(res.data.zipKey);
    } catch (err: unknown) {
      if (montadoRef.current) setError((err as Error)?.message || 'Error al enviar la factura a DIAN');
    } finally {
      if (montadoRef.current) setLoading(false);
    }
  }, [payload, conPlazo]);

  const handleConsultarZip = useCallback(async () => {
    if (!zipKey) return;
    setZipLoading(true);
    setZipError(null);
    try {
      const res = await conPlazo((signal) => consultarEstadoZip(zipKey, { signal }));
      if (!montadoRef.current) return;
      if (!res) { setZipError(mensajeCorte()); return; }
      setZipResultado(res);
    } catch (err: unknown) {
      if (montadoRef.current) setZipError((err as Error)?.message || 'Error al consultar el estado del ZIP');
    } finally {
      if (montadoRef.current) setZipLoading(false);
    }
  }, [zipKey, conPlazo]);

  /** Corta la petición en curso (envío o consulta de ZIP). */
  const handleCancelar = useCallback(() => {
    motivoRef.current = 'usuario';
    controlRef.current?.abort();
  }, []);

  const handleReset = useCallback(() => {
    controlRef.current?.abort();
    setPayload(payloadInicialTexto());
    setResultado(null);
    setError(null);
    setZipKey(null);
    setZipResultado(null);
    setZipError(null);
  }, []);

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
    handleCancelar,
    handleReset,
  };
}
