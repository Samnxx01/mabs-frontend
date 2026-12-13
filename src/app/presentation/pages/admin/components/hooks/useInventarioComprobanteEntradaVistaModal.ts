import React from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type ComprobanteEntradaDetalle } from '@/app/services/inventarioService';
import { subtotalLineaComprobanteEntrada } from '@/app/presentation/pages/admin/utils/ordenCompraLineaCalculo';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { InventarioComprobanteEntradaVistaModalProps } from './inventarioComprobanteEntradaVistaModalTipos';

/**
 * Estado, efectos y acciones de InventarioComprobanteEntradaVistaModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioComprobanteEntradaVistaModal(props: InventarioComprobanteEntradaVistaModalProps) {
  const { open, recepcionId, onOpenChange, onConfirmarComprobante, confirmandoIds, onCambio } = props;

  const [loading, setLoading] = React.useState(false);

  const [detalle, setDetalle] = React.useState<ComprobanteEntradaDetalle | null>(null);

  const [editando, setEditando] = React.useState(false);

  const [guardando, setGuardando] = React.useState(false);

  const [cantidades, setCantidades] = React.useState<Record<string, string>>({});

  const [anulando, setAnulando] = React.useState(false);

  const [anulacionOpen, setAnulacionOpen] = React.useState(false);

  const [justificacionAnulacion, setJustificacionAnulacion] = React.useState('');

  const [regenerando, setRegenerando] = React.useState(false);


  // `onOpenChange` cambia en cada render del padre: se lee desde un ref para que no vuelva a pedir el comprobante
  // (borraría las cantidades que se estén editando). `recepcionVisible` es el comprobante que se está mostrando.
  const onOpenChangeRef = React.useRef(onOpenChange);
  const recepcionVisible = React.useRef(recepcionId);
  React.useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
    recepcionVisible.current = recepcionId;
  });

  /** Relee tras una acción; si entretanto se abrió otro comprobante, la respuesta se descarta. */
  const cargarDetalle = React.useCallback(async (): Promise<void> => {
    if (!recepcionId) return;
    const data = await inventarioService.obtenerDetalleComprobanteEntrada(recepcionId);
    if (recepcionVisible.current !== recepcionId) return;
    setDetalle(data);
    setCantidades(Object.fromEntries(data.items.map((item) => [
      item.lineaKey || `${item.sku}-${item.bodega}`,
      String(item.cantidadRecibida),
    ])));
  }, [recepcionId]);


  // Sin comprobante que mostrar: limpia el detalle durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, recepcionId], () => { if (!open || !recepcionId) setDetalle(null); }, { incluirMontaje: true });
  React.useEffect(() => {
    if (!open || !recepcionId) return;
    let cancelled = false;
    const cargar = async (): Promise<void> => {
      try {
        setLoading(true);
        const data = await inventarioService.obtenerDetalleComprobanteEntrada(recepcionId);
        if (!cancelled) {
          setDetalle(data);
          setEditando(false);
          setCantidades(Object.fromEntries(data.items.map((item) => [
            item.lineaKey || `${item.sku}-${item.bodega}`,
            String(item.cantidadRecibida),
          ])));
        }
      } catch (error) {
        console.error('Error cargando comprobante:', error);
        toast.error('No se pudo cargar el comprobante de entrada.');
        if (!cancelled) onOpenChangeRef.current(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void cargar();
    return () => {
      cancelled = true;
    };
  }, [open, recepcionId]);


  const desgloseEditado = React.useMemo(() => (detalle?.items || []).map((item) => {
    const key = item.lineaKey || `${item.sku}-${item.bodega}`;
    const cantidadOriginal = Number(item.cantidadRecibida || 0);
    const cantidad = editando ? Number(cantidades[key] || 0) : cantidadOriginal;
    const factor = cantidadOriginal > 0 ? cantidad / cantidadOriginal : 0;
    const escalar = (valor?: number) => Math.round((Number(valor || 0) * factor + Number.EPSILON) * 100) / 100;
    return {
      key,
      cantidad,
      subtotalBruto: escalar(item.desglose?.subtotalBruto),
      descuento: escalar(item.desglose?.descuento),
      baseGravable: escalar(item.desglose?.baseGravable),
      iva: escalar(item.desglose?.iva),
      total: item.desglose
        ? escalar(item.desglose.total)
        : subtotalLineaComprobanteEntrada(cantidad, Number(item.costoUnitario || 0)),
    };
  }), [detalle, editando, cantidades]);

  const resumen = React.useMemo(() => desgloseEditado.reduce((acc, item) => ({
    subtotalBruto: acc.subtotalBruto + item.subtotalBruto,
    descuento: acc.descuento + item.descuento,
    baseGravable: acc.baseGravable + item.baseGravable,
    iva: acc.iva + item.iva,
    total: acc.total + item.total,
  }), { subtotalBruto: 0, descuento: 0, baseGravable: 0, iva: 0, total: 0 }), [desgloseEditado]);

  const total = resumen.total;

  const estadoNorm = String(detalle?.estado || '').trim().toUpperCase();

  const pendienteConfirmacion = estadoNorm === 'PENDIENTE_APROBACION';

  const anuladaParaRegenerar = estadoNorm === 'ANULADA';

  const confirmando = Boolean(recepcionId && confirmandoIds?.has(recepcionId));

  const mostrarAnular = Boolean(recepcionId) && !anuladaParaRegenerar;


  const guardarEdicion = async (): Promise<void> => {
    if (!recepcionId || !detalle) return;
    const items = detalle.items.map((item) => {
      const key = item.lineaKey || `${item.sku}-${item.bodega}`;
      return {
        ordenItemIndex: item.ordenItemIndex,
        sku: item.sku,
        cantidadRecibida: Number(cantidades[key]),
      };
    });
    if (items.some((item) => !Number.isFinite(item.cantidadRecibida) || item.cantidadRecibida <= 0)) {
      toast.error('Todas las cantidades recibidas deben ser mayores que cero.');
      return;
    }
    try {
      setGuardando(true);
      await inventarioService.actualizarComprobanteEntradaPendiente(recepcionId, { items });
      await cargarDetalle();
      setEditando(false);
      toast.success('Comprobante actualizado. Ya puede confirmarlo.');
    } catch (error) {
      console.error('Error actualizando comprobante:', error);
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar el comprobante.');
    } finally {
      setGuardando(false);
    }
  };


  const anularComprobante = async (): Promise<void> => {
    if (!recepcionId || justificacionAnulacion.trim().length < 5) {
      toast.error('Indique una justificacion de al menos 5 caracteres.');
      return;
    }
    try {
      setAnulando(true);
      await inventarioService.anularRecepcionOrdenCompra(recepcionId, justificacionAnulacion.trim());
      await cargarDetalle();
      await onCambio?.(recepcionId);
      setAnulacionOpen(false);
      setJustificacionAnulacion('');
      toast.success('Comprobante anulado. Kardex, contable y orden de compra fueron revertidos; ya puede regenerarlo.');
    } catch (error) {
      console.error('Error anulando comprobante:', error);
      toast.error(error instanceof Error ? error.message : 'No se pudo anular el comprobante.');
    } finally {
      setAnulando(false);
    }
  };


  const regenerarComprobante = async (): Promise<void> => {
    if (!recepcionId) return;
    try {
      setRegenerando(true);
      // Reusa el mismo endpoint de confirmación: al estar ANULADA, el backend reconoce
      // el comprobante y lo reconstruye sobre la misma secuencia/numeroRecepcion, con
      // los mismos items de la orden de compra que tenía antes de anularse.
      await onConfirmarComprobante?.(recepcionId);
      await cargarDetalle();
      await onCambio?.(recepcionId);
    } finally {
      setRegenerando(false);
    }
  };

  return {
    desgloseEditado,
    resumen,
    total,
    pendienteConfirmacion,
    anuladaParaRegenerar,
    confirmando,
    mostrarAnular,
    guardarEdicion,
    anularComprobante,
    regenerarComprobante,
    loading,
    detalle,
    editando,
    setEditando,
    guardando,
    cantidades,
    setCantidades,
    anulando,
    anulacionOpen,
    setAnulacionOpen,
    justificacionAnulacion,
    setJustificacionAnulacion,
    regenerando,
  };
}
