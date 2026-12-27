/**
 * Borrador y emisión de una factura de servicios. La clave de idempotencia se genera una vez por factura, se conserva en
 * los reintentos y solo cambia al empezar otra; `enVuelo` bloquea el doble clic.
 */
import { useCallback, useRef, useState } from 'react';
import { nuevaIdempotencyKey } from '@/app/services/compras/erroresComprasService';
import { emitirFacturaServicios, esFacturaDuplicada, facturaDeDuplicada } from '@/app/services/facturacion/facturaServicioService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import { erroresFactura, hoyColombia, lineaDesdeConcepto, solicitudFactura, subtotalPrevio } from '@/app/utils/facturacionServicios';
import type { BorradorFactura, ConceptoFacturacion, FacturaEmitida, LineaServicio } from '@/app/types/facturacionServicios';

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
  const enVuelo = useRef(false);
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

  /** Valida el borrador antes de abrir la confirmación. */
  const revisar = useCallback(() => {
    const encontrados = erroresFactura(borrador, hoyColombia());
    setErrores(encontrados);
    setError(null);
    setConfirmando(encontrados.length === 0);
  }, [borrador]);
  const cancelar = useCallback(() => { if (!enVuelo.current) setConfirmando(false); }, []);

  const emitir = useCallback(async () => {
    if (enVuelo.current || factura) return;
    enVuelo.current = true;
    setEmitiendo(true);
    setError(null);
    const solicitud = solicitudFactura(borrador, clave);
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
  }, [borrador, clave, factura]);

  const nueva = useCallback(() => {
    setBorrador(borradorVacio());
    setClave(nuevaIdempotencyKey());
    setFactura(null);
    setErrores([]);
    setError(null);
    setAviso(null);
    setClaveUsada(false);
    enviadas.current.clear();
  }, []);

  return {
    borrador, cambiar, agregarLinea, cambiarLinea, quitarLinea,
    subtotal: subtotalPrevio(borrador.lineas),
    errores, error, aviso, claveUsada, confirmando, emitiendo, factura, revisar, cancelar, emitir, nueva,
  };
}
