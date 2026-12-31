/**
 * Venta de la pantalla «POS electrónico»: carrito por escáner/SKU, medios de pago, cliente opcional, vista previa del
 * servidor y emisión del documento equivalente POS. Mismo flujo que el documento soporte: la clave de idempotencia se
 * genera una vez por venta y se conserva en los reintentos; solo se emite exactamente la solicitud revisada y `enVuelo`
 * bloquea el doble clic.
 * EN: Cart, payments, server preview and issuing of the POS electronic document.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { nuevaIdempotencyKey } from '@/app/services/compras/erroresComprasService';
import { posService } from '@/app/services/posService';
import { documentoPosDeDuplicado, emitirDocumentoPos, previsualizarDocumentoPos } from '@/app/services/pos/documentoPosService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import {
  agregarAlCarritoPos, claveUuidPos, completarEfectivoPos, erroresCarritoPos, recibidoPagosPos, solicitudDocumentoPos, subtotalCarritoPos,
} from '@/app/utils/documentoPos';
import type { Adquirente } from '@/app/types/facturacionServicios';
import type { DocumentoPosEmitido, LineaCarritoPos, PagoPos, SolicitudDocumentoPos, VistaPreviaPos } from '@/app/types/documentoPos';

const PAGO_INICIAL: PagoPos[] = [{ medio: 'EFECTIVO', valor: 0 }];
const claveNueva = (): string => claveUuidPos(nuevaIdempotencyKey());

export function useVentaPosElectronico({ turnoId, cajaId, alEmitir }: { turnoId: string | null; cajaId: string | null; alEmitir?: () => void }) {
  const [scan, setScan] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [lineas, setLineas] = useState<LineaCarritoPos[]>([]);
  const [pagos, setPagos] = useState<PagoPos[]>(PAGO_INICIAL);
  const [cliente, setCliente] = useState<Adquirente | null>(null);
  const [clave, setClave] = useState(claveNueva);
  const [errores, setErrores] = useState<string[]>([]);
  const [vista, setVista] = useState<{ abierta: boolean; datos: VistaPreviaPos | null; cargando: boolean; error: string | null }>(
    { abierta: false, datos: null, cargando: false, error: null },
  );
  const [emitiendo, setEmitiendo] = useState(false);
  const [resultado, setResultado] = useState<{ documento: DocumentoPosEmitido | null; aviso: string | null; error: string | null }>(
    { documento: null, aviso: null, error: null },
  );
  const scanRef = useRef<HTMLInputElement>(null);
  const enVuelo = useRef(false);
  const revisada = useRef<SolicitudDocumentoPos | null>(null);
  const abortVista = useRef<AbortController | null>(null);
  useEffect(() => () => abortVista.current?.abort(), []);

  const agregarProducto = useCallback(async () => {
    const q = scan.trim();
    if (!q || !cajaId || buscando) return;
    setBuscando(true);
    try {
      const p = await posService.buscarProducto(q, cajaId);
      setLineas((prev) => agregarAlCarritoPos(prev, p));
      setErrores([]);
      setScan('');
      if (p.stockDisponible <= 0) setResultado((r) => ({ ...r, error: `${p.nombre}: sin stock en ${p.bodega}. La emisión lo rechazará.` }));
    } catch (e) {
      setResultado((r) => ({ ...r, error: extractApiErrorMessage(e) }));
    } finally {
      setBuscando(false);
      scanRef.current?.focus();
    }
  }, [scan, cajaId, buscando]);

  const cambiarLinea = useCallback((sku: string, cambios: Partial<LineaCarritoPos>) => {
    setLineas((prev) => prev.map((l) => (l.sku === sku ? { ...l, ...cambios } : l)));
    setErrores([]);
  }, []);
  const quitarLinea = useCallback((sku: string) => setLineas((prev) => prev.filter((l) => l.sku !== sku)), []);
  const cambiarPago = useCallback((indice: number, cambios: Partial<PagoPos>) => {
    setPagos((prev) => prev.map((p, i) => (i === indice ? { ...p, ...cambios } : p)));
    setErrores([]);
  }, []);
  const agregarPago = useCallback(() => setPagos((prev) => [...prev, { medio: 'TARJETA', valor: 0 }]), []);
  const quitarPago = useCallback((indice: number) => setPagos((prev) => prev.filter((_, i) => i !== indice)), []);

  /** Valida, abre la confirmación y pide la vista previa al servidor (impuestos y total definitivos). */
  const revisar = useCallback(async () => {
    if (!turnoId) return;
    const encontrados = erroresCarritoPos(lineas, pagos);
    setErrores(encontrados);
    setResultado((r) => ({ ...r, error: null }));
    if (encontrados.length) return;
    abortVista.current?.abort();
    const control = new AbortController();
    abortVista.current = control;
    const solicitud = solicitudDocumentoPos({ turnoId, lineas, pagos, clave, terceroId: cliente?.id ?? null });
    revisada.current = null;
    setVista({ abierta: true, datos: null, cargando: true, error: null });
    try {
      const datos = await previsualizarDocumentoPos(solicitud, control.signal);
      if (control.signal.aborted) return;
      revisada.current = solicitud;
      setVista({ abierta: true, datos, cargando: false, error: null });
    } catch (e) {
      if (control.signal.aborted) return;
      const existente = documentoPosDeDuplicado(e);
      if (existente) {
        setResultado({ documento: existente, aviso: extractApiErrorMessage(e), error: null });
        setVista({ abierta: false, datos: null, cargando: false, error: null });
      } else {
        setVista({ abierta: true, datos: null, cargando: false, error: extractApiErrorMessage(e) });
      }
    }
  }, [turnoId, lineas, pagos, clave, cliente]);

  const cancelar = useCallback(() => {
    if (enVuelo.current) return;
    abortVista.current?.abort();
    setVista({ abierta: false, datos: null, cargando: false, error: null });
  }, []);

  const emitir = useCallback(async () => {
    const solicitud = revisada.current;
    if (enVuelo.current || !solicitud) return;
    enVuelo.current = true;
    setEmitiendo(true);
    try {
      const documento = await emitirDocumentoPos(solicitud);
      setResultado({ documento, aviso: null, error: null });
      alEmitir?.();
    } catch (e) {
      const existente = documentoPosDeDuplicado(e);
      // La clave se conserva: si fue un corte de red, reintentar no duplica la venta.
      setResultado(existente ? { documento: existente, aviso: extractApiErrorMessage(e), error: null } : { documento: null, aviso: null, error: extractApiErrorMessage(e) });
      if (existente) alEmitir?.();
    } finally {
      enVuelo.current = false;
      setEmitiendo(false);
      setVista({ abierta: false, datos: null, cargando: false, error: null });
    }
  }, [alEmitir]);

  /** Suma al efectivo lo que falta según la vista previa y la cierra para volver a revisar. */
  const completarConEfectivo = useCallback((faltante: number) => {
    setPagos((prev) => completarEfectivoPos(prev, faltante));
    cancelar();
  }, [cancelar]);

  /** Siguiente venta: carrito vacío y clave nueva. */
  const nuevaVenta = useCallback(() => {
    setLineas([]);
    setPagos(PAGO_INICIAL);
    setCliente(null);
    setClave(claveNueva());
    setErrores([]);
    setResultado({ documento: null, aviso: null, error: null });
    revisada.current = null;
    setTimeout(() => scanRef.current?.focus(), 0);
  }, []);

  /** Reemplaza el documento mostrado (por ejemplo, tras «Enviar a la DIAN») sin tocar la venta. */
  const actualizarDocumento = useCallback((documento: DocumentoPosEmitido) => {
    setResultado((r) => (r.documento?.id === documento.id ? { ...r, documento } : r));
  }, []);

  const subtotal = subtotalCarritoPos(lineas);
  return {
    scanRef, scan, setScan, buscando, agregarProducto, lineas, cambiarLinea, quitarLinea,
    pagos, cambiarPago, agregarPago, quitarPago, completarConEfectivo,
    cliente, setCliente, subtotal, recibido: recibidoPagosPos(pagos), errores,
    vista, revisar, cancelar, emitir, emitiendo, resultado, nuevaVenta, actualizarDocumento,
  };
}
