/**
 * Borrador y emisión de una factura de servicios. La clave de idempotencia se genera una vez por factura, se conserva en
 * los reintentos y solo cambia al empezar otra; `enVuelo` bloquea el doble clic.
 */
import { useCallback, useRef, useState } from 'react';
import { nuevaIdempotencyKey } from '@/app/services/compras/erroresComprasService';
import { emitirFacturaServicios } from '@/app/services/facturacion/facturaServicioService';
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
  const enVuelo = useRef(false);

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
    try {
      setFactura(await emitirFacturaServicios(solicitudFactura(borrador, clave)));
    } catch (e) {
      setError(extractApiErrorMessage(e));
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
  }, []);

  return {
    borrador, cambiar, agregarLinea, cambiarLinea, quitarLinea,
    subtotal: subtotalPrevio(borrador.lineas),
    errores, error, confirmando, emitiendo, factura, revisar, cancelar, emitir, nueva,
  };
}
