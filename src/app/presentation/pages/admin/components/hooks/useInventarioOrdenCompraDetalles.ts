// Estado y acciones del detalle de orden de compra.
import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type EstadoOrdenCompraConfig, type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { resumenOrden } from '@/app/services/inventario/desgloseCompra';
import { puedeConfirmarOrdenCompra } from '@/app/presentation/pages/admin/utils/estadoOrdenCompraUi';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Detalle de una orden de compra y su confirmación en segundo plano.
 * @param p.ordenProp Orden seleccionada; se recarga completa al abrir. @param p.onOrdenActualizada Recibe la orden confirmada.
 */
export function useInventarioOrdenCompraDetalles({ open, onOpenChange, ordenProp, estadosOrden, onOrdenActualizada }: { open: boolean; onOpenChange: (open: boolean) => void; ordenProp: InventarioOrdenCompra | null; estadosOrden: EstadoOrdenCompraConfig[]; onOrdenActualizada?: (orden: InventarioOrdenCompra) => void }) {
  const [ordenLocal, setOrdenLocal] = useState<InventarioOrdenCompra | null>(null);
  // Set de ids en confirmación (no un solo booleano): el modal se queda montado y puede
  // reabrirse con OTRA orden mientras una confirmación anterior sigue corriendo en segundo
  // plano — un booleano único dejaba el botón de la orden nueva bloqueado por la vieja.
  const [confirmandoIds, setConfirmandoIds] = useState<Set<string>>(new Set());
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  const orden = ordenLocal ?? ordenProp;
  const ordenIdActual = getOrdenCompraId(orden);
  const confirmando = Boolean(ordenIdActual && confirmandoIds.has(ordenIdActual));
  const mostrarConfirmar = Boolean(orden && puedeConfirmarOrdenCompra(orden.estado, estadosOrden));
  const resumen = useMemo(() => resumenOrden(orden?.items ?? []), [orden]);

  // Al abrir o cambiar la orden: fija la orden local y marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, ordenProp], () => {
    setOrdenLocal(open ? ordenProp : null);
    setCargandoDetalle(Boolean(open && ordenProp && getOrdenCompraId(ordenProp)));
  }, { incluirMontaje: true });
  React.useEffect(() => {
    if (!open || !ordenProp) return;
    const ordenId = getOrdenCompraId(ordenProp);
    if (!ordenId) return;
    // Al cambiar de orden, la respuesta de la anterior ya no se aplica.
    let vigente = true;
    void inventarioService
      .obtenerOrdenCompra(ordenId)
      .then((detalle) => { if (vigente) setOrdenLocal(detalle); })
      .catch(() => { if (vigente) setOrdenLocal(ordenProp); })
      .finally(() => { if (vigente) setCargandoDetalle(false); });
    return () => { vigente = false; };
  }, [open, ordenProp]);

  const confirmarOrden = async (): Promise<void> => {
    const ordenId = getOrdenCompraId(orden);
    if (!ordenId || !mostrarConfirmar || !orden) {
      if (!ordenId) toast.error('No se pudo identificar la orden de compra.');
      return;
    }
    const numeroOrden = orden.numeroOrden;

    // Confirmar genera movimientos + comprobante contable por cada ítem de la orden — puede
    // tardar varios segundos. Cerramos el modal ya y avisamos por toast al terminar, en vez
    // de dejar el formulario bloqueado esperando la respuesta. El resultado igual se refleja
    // en la tabla vía onOrdenActualizada, aunque el modal ya esté cerrado o muestre otra orden.
    onOpenChange(false);
    setConfirmandoIds((prev) => new Set(prev).add(ordenId));
    const toastId = toast.loading(`Confirmando orden ${numeroOrden}...`);
    try {
      const data = await inventarioService.confirmarOrdenCompra(ordenId);
      const base = data?.orden ?? orden;
      const actualizada: InventarioOrdenCompra = {
        ...base,
        estado: 'CONFIRMADO',
        comprobanteContable: base.comprobanteContable ?? {
          numero: data?.comprobanteContable?.numero,
          documentoSoporteId: data?.comprobanteContable?.documentoSoporteId ?? null,
          confirmadoEn: new Date().toISOString(),
        },
      };
      // Solo pisa el estado local si el modal sigue mostrando ESTA orden — si mientras
      // tanto se abrió otra, no queremos sobreescribirla con datos de la confirmación vieja.
      // Se compara contra el estado actual, no contra el capturado al pulsar el botón.
      setOrdenLocal((visible) => (getOrdenCompraId(visible) === ordenId ? actualizada : visible));
      onOrdenActualizada?.(actualizada);
      toast.update(toastId, {
        render: `Orden ${numeroOrden} confirmada. Comprobante contable ${data?.comprobanteContable?.numero || ''} generado.`,
        type: 'success',
        isLoading: false,
        autoClose: 6000,
      });
    } catch (error) {
      toast.update(toastId, {
        render: error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo confirmar la orden.',
        type: 'error',
        isLoading: false,
        autoClose: 8000,
      });
    } finally {
      setConfirmandoIds((prev) => {
        const next = new Set(prev);
        next.delete(ordenId);
        return next;
      });
    }
  };

  return {
    cargandoDetalle,
    orden,
    confirmando,
    mostrarConfirmar,
    resumen,
    confirmarOrden,
  };
}
