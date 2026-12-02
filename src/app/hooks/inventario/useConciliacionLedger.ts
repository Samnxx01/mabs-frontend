import React, { useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type LedgerByInvoiceResponse } from '@/app/services/inventarioService';

/**
 * Consulta de movimientos del ledger por documento.
 * - Service: inventarioService.obtenerLedgerPorInvoice (GET /api/inventario/ledger/by-invoice/{invoiceId}).
 * - Cuándo: solo al llamar consultar (botón o Enter).
 * - Entrega: invoiceId, loading, result, tono de validación y manejadores. Errores: toast y result null.
 * - Al desmontar: NO EXISTE cancelación.
 */
export function useConciliacionLedger() {
  const [invoiceId, setInvoiceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LedgerByInvoiceResponse | null>(null);

  const consultar = async (): Promise<void> => {
    const id = invoiceId.trim();
    if (!id) {
      toast.error('Ingresa un ID de factura, orden de compra o factura DIAN.');
      return;
    }
    try {
      setLoading(true);
      const data = await inventarioService.obtenerLedgerPorInvoice(id);
      setResult(data);
      if (!data?.movements?.length) {
        toast.info('No se encontraron movimientos asociados al ID consultado.');
      }
    } catch (error) {
      console.error('Error consultando conciliacion:', error);
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo consultar la conciliacion.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') void consultar();
  };

  const validacionTone: 'success' | 'warning' | 'destructive' | 'muted' = (() => {
    if (!result?.documentoTipo) return 'muted';
    if (result.validada) return 'success';
    if (result.documentoTipo === 'ORDEN_COMPRA') return 'muted';
    return 'warning';
  })();

  return { invoiceId, setInvoiceId, loading, result, consultar, onKeyDown, validacionTone };
}
