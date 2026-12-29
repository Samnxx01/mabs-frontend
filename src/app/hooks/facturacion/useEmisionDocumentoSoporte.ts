/**
 * Borrador y emisión de un documento soporte electrónico. Mismo flujo que la factura de servicios: la clave de
 * idempotencia se genera una vez por documento y se conserva en los reintentos; «Revisar y emitir» pide la vista previa
 * al servidor (sin tomar consecutivo) y solo desde ella se emite exactamente la solicitud revisada. `enVuelo` bloquea
 * el doble clic.
 * EN: Draft, server preview and issuing of a support document; idempotent and double-click safe.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { nuevaIdempotencyKey } from '@/app/services/compras/erroresComprasService';
import {
  documentoDeDuplicado, emitirDocumentoSoporte, esDocumentoDuplicado, previsualizarDocumentoSoporte,
} from '@/app/services/facturacion/documentoSoporteService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import { erroresSoporte, lineaSoporteVacia, solicitudSoporte, subtotalSoporte } from '@/app/utils/documentoSoporte';
import { hoyColombia } from '@/app/utils/facturacionServicios';
import type {
  BorradorDocumentoSoporte, DocumentoSoporteEmitido, LineaSoporte, SolicitudDocumentoSoporte, VistaPreviaSoporte,
} from '@/app/types/documentoSoporte';

const borradorVacio = (): BorradorDocumentoSoporte => ({
  vendedor: null, procedencia: 'RESIDENTE', lineas: [lineaSoporteVacia(nuevaIdempotencyKey(), hoyColombia())],
  formaPago: 'CONTADO', fechaVencimiento: '', metodoPagoId: '', observaciones: '',
});

export function useEmisionDocumentoSoporte(alEmitir?: () => void) {
  const [borrador, setBorrador] = useState<BorradorDocumentoSoporte>(borradorVacio);
  const [clave, setClave] = useState(nuevaIdempotencyKey);
  const [confirmando, setConfirmando] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [documento, setDocumento] = useState<DocumentoSoporteEmitido | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [claveUsada, setClaveUsada] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState<VistaPreviaSoporte | null>(null);
  const [previsualizando, setPrevisualizando] = useState(false);
  const [errorVista, setErrorVista] = useState<string | null>(null);
  const enVuelo = useRef(false);
  const revisada = useRef<SolicitudDocumentoSoporte | null>(null);
  const abortVista = useRef<AbortController | null>(null);
  const enviadas = useRef(new Set<string>());
  useEffect(() => () => abortVista.current?.abort(), []);

  const cambiar = useCallback((cambios: Partial<BorradorDocumentoSoporte>) => {
    setBorrador((b) => ({ ...b, ...cambios }));
    setErrores([]);
  }, []);
  const agregarLinea = useCallback(() => {
    setBorrador((b) => ({ ...b, lineas: [...b.lineas, lineaSoporteVacia(nuevaIdempotencyKey(), hoyColombia())] }));
  }, []);
  const cambiarLinea = useCallback((uid: string, cambios: Partial<LineaSoporte>) => {
    setBorrador((b) => ({ ...b, lineas: b.lineas.map((l) => (l.uid === uid ? { ...l, ...cambios } : l)) }));
    setErrores([]);
  }, []);
  const quitarLinea = useCallback((uid: string) => {
    setBorrador((b) => ({ ...b, lineas: b.lineas.filter((l) => l.uid !== uid) }));
  }, []);

  /** Valida, abre la confirmación y pide la vista previa al servidor. */
  const revisar = useCallback(async () => {
    const encontrados = erroresSoporte(borrador, hoyColombia());
    setErrores(encontrados);
    setError(null);
    if (encontrados.length) return;
    abortVista.current?.abort();
    const control = new AbortController();
    abortVista.current = control;
    const solicitud = solicitudSoporte(borrador, clave);
    revisada.current = null;
    setVistaPrevia(null);
    setErrorVista(null);
    setConfirmando(true);
    setPrevisualizando(true);
    try {
      const vista = await previsualizarDocumentoSoporte(solicitud, control.signal);
      if (control.signal.aborted) return;
      revisada.current = solicitud;
      setVistaPrevia(vista);
    } catch (e) {
      if (control.signal.aborted) return;
      const existente = documentoDeDuplicado(e);
      if (existente) {
        setAviso(extractApiErrorMessage(e));
        setDocumento(existente);
        setConfirmando(false);
      } else {
        setErrorVista(extractApiErrorMessage(e));
      }
    } finally {
      if (!control.signal.aborted) setPrevisualizando(false);
    }
  }, [borrador, clave]);

  const cancelar = useCallback(() => {
    if (enVuelo.current) return;
    abortVista.current?.abort();
    setPrevisualizando(false);
    setConfirmando(false);
  }, []);

  const emitir = useCallback(async () => {
    const solicitud = revisada.current;
    if (enVuelo.current || documento || !solicitud) return;
    enVuelo.current = true;
    setEmitiendo(true);
    setError(null);
    enviadas.current.add(JSON.stringify(solicitud));
    try {
      setDocumento(await emitirDocumentoSoporte(solicitud));
      alEmitir?.();
    } catch (e) {
      const existente = documentoDeDuplicado(e);
      if (existente) {
        const cambio = enviadas.current.size > 1
          ? ' El formulario cambió después: este es el documento emitido antes y esos cambios no se aplicaron.' : '';
        setAviso(`${extractApiErrorMessage(e)}${cambio}`);
        setDocumento(existente);
      } else {
        setError(extractApiErrorMessage(e));
        setClaveUsada(esDocumentoDuplicado(e));
      }
    } finally {
      enVuelo.current = false;
      setEmitiendo(false);
      setConfirmando(false);
    }
  }, [documento, alEmitir]);

  const nuevo = useCallback(() => {
    setBorrador(borradorVacio());
    setClave(nuevaIdempotencyKey());
    setDocumento(null);
    setErrores([]);
    setError(null);
    setAviso(null);
    setClaveUsada(false);
    setVistaPrevia(null);
    revisada.current = null;
    enviadas.current.clear();
  }, []);

  return {
    borrador, cambiar, agregarLinea, cambiarLinea, quitarLinea,
    subtotal: subtotalSoporte(borrador.lineas),
    errores, error, aviso, claveUsada, confirmando, emitiendo, documento, revisar, cancelar, emitir, nuevo,
    vistaPrevia, previsualizando, errorVista,
  };
}
