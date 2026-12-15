/** Descarga el comprobante confirmado y conserva la señal de carga y mensajes. */
import { useState } from 'react';
import { toast } from 'react-toastify';
import { descargarComprobantePedidoPdfAlmacenado } from '@/app/utils/checkoutComprobantePdf';
import type { CheckoutConfirmacionPedido } from '@/app/types/checkoutConfirmacion';
export function useDescargarComprobantePedido(pedido: CheckoutConfirmacionPedido) {
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  const handleDescargarPdf = async (): Promise<void> => {
    setDescargandoPdf(true);
    try {
      await descargarComprobantePedidoPdfAlmacenado(pedido);
      toast.success('Comprobante PDF descargado (documento almacenado de forma permanente).');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo generar el PDF');
    } finally {
      setDescargandoPdf(false);
    }
  };

  return { descargandoPdf, handleDescargarPdf };
}
