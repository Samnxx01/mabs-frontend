/**
 * Borrador y emisión de una factura de servicios. La clave de idempotencia se genera una vez por factura, se conserva en
 * los reintentos y solo cambia al empezar otra; `enVuelo` bloquea el doble clic.
 * «Revisar y emitir» pide primero la vista previa al servidor (impuestos y totales definitivos, sin tomar consecutivo);
 * solo con la vista previa cargada se habilita «Confirmar y emitir», y se emite exactamente la solicitud revisada.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { nuevaIdempotencyKey } from '@/app/services/compras/erroresComprasService';
import {
  emitirFacturaServicios, esFacturaDuplicada, facturaDeDuplicada, previsualizarFacturaServicios,
} from '@/app/services/facturacion/facturaServicioService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import { erroresFactura, hoyColombia, lineaDesdeConcepto, solicitudFactura, subtotalPrevio } from '@/app/utils/facturacionServicios';
import type {
  BorradorFactura, ConceptoFacturacion, FacturaEmitida, LineaServicio, SolicitudFacturaServicios, VistaPreviaFactura,
} from '@/app/types/facturacionServicios';

const borradorVacio = (): BorradorFactura => ({
  adquirente: null, lineas: [], formaPago: 'CONTADO', fechaVencimiento: '', metodoPagoId: '', observaciones: '',
});

export function useEmisionFacturaServicios() {
  const [borrador, setBorrador] = useState<BorradorFactura>(borradorVacio);
  const [clave, setClave] = useState(nuevaIdempotencyKey);
  const [confirmando, setConfirmando] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);
  const [errores, setErrores] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [factura, setFactura] = useState<FacturaEmitida | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [claveUsada, setClaveUsada] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState<VistaPreviaFactura | null>(null);
  const [previsualizando, setPrevisualizando] = useState(false);
  const [errorVista, setErrorVista] = useState<string | null>(null);
  const enVuelo = useRef(false);
  // Solicitud que generó la vista previa: es la que se emite.
  const revisada = useRef<SolicitudFacturaServicios | null>(null);
  const abortVista = useRef<AbortController | null>(null);
  useEffect(() => () => abortVista.current?.abort(), []);
  // Solicitudes distintas enviadas con la clave vigente.
  const enviadas = useRef(new Set<string>());

  const cambiar = useCallback((cambios: Partial<BorradorFactura>) => {
    setBorrador((b) => ({ ...b, ...cambios }));
    setErrores([]);
  }, []);
  const agregarLinea = useCallback((concepto: ConceptoFacturacion) => {
    setBorrador((b) => ({ ...b, lineas: [...b.lineas, lineaDesdeConcepto(concepto, nuevaIdempotencyKey())] }));
    setErrores([]);
  }, []);
  const cambiarLinea = useCallback((uid: string, cambios: Partial<LineaServicio>) => {
    setBorrador((b) => ({ ...b, lineas: b.lineas.map((l) => (l.uid === uid ? { ...l, ...cambios } : l)) }));
    setErrores([]);
  }, []);
  const quitarLinea = useCallback((uid: string) => {
    setBorrador((b) => ({ ...b, lineas: b.lineas.filter((l) => l.uid !== uid) }));
  }, []);

  /** Valida el borrador, abre la confirmación y pide la vista previa al servidor. */
  const revisar = useCallback(async () => {
    const encontrados = erroresFactura(borrador, hoyColombia());
    setErrores(encontrados);
    setError(null);
    if (encontrados.length) return;
    abortVista.current?.abort();
    const control = new AbortController();
    abortVista.current = control;
    const solicitud = solicitudFactura(borrador, clave);
    revisada.current = null;
    setVistaPrevia(null);
    setErrorVista(null);
    setConfirmando(true);
    setPrevisualizando(true);
    try {
      const vista = await previsualizarFacturaServicios(solicitud, control.signal);
      if (control.signal.aborted) return;
      revisada.current = solicitud;
      setVistaPrevia(vista);
    } catch (e) {
      if (control.signal.aborted) return;
      const existente = facturaDeDuplicada(e);
      if (existente) {
        setAviso(extractApiErrorMessage(e));
        setFactura(existente);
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
    if (enVuelo.current || factura || !solicitud) return;
    enVuelo.current = true;
    setEmitiendo(true);
    setError(null);
    enviadas.current.add(JSON.stringify(solicitud));
    try {
      setFactura(await emitirFacturaServicios(solicitud));
    } catch (e) {
      const existente = facturaDeDuplicada(e);
      if (existente) {
        const cambio = enviadas.current.size > 1
          ? ' El formulario cambió después: esta es la factura emitida antes y esos cambios no se aplicaron.' : '';
        setAviso(`${extractApiErrorMessage(e)}${cambio}`);
        setFactura(existente);
      } else {
        setError(extractApiErrorMessage(e));
        setClaveUsada(esFacturaDuplicada(e));
      }
    } finally {
      enVuelo.current = false;
      setEmitiendo(false);
      setConfirmando(false);
    }
  }, [factura]);

  const nueva = useCallback(() => {
    setBorrador(borradorVacio());
    setClave(nuevaIdempotencyKey());
    setFactura(null);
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
    subtotal: subtotalPrevio(borrador.lineas),
    errores, error, aviso, claveUsada, confirmando, emitiendo, factura, revisar, cancelar, emitir, nueva,
    vistaPrevia, previsualizando, errorVista,
  };
}
