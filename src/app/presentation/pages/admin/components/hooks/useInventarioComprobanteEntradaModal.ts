// Estado y acciones del comprobante de entrada: confirmar, anular e imprimir.
import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import inventarioService, { type RecepcionOrdenCompraResponse } from '@/app/services/inventarioService';
import { resumenRecepcion, totalRecepcion } from '@/app/services/inventario/desgloseCompra';
import { imprimirComprobanteEntrada } from '@/app/services/inventario/comprobanteEntradaImpresion';
import type { DocumentoSoporte } from '@/app/types/inventarioProductosPresentacion';
import type { PrintDocumentFooterConfig } from '@/lib/print/printDocument';
import { labelEstadoComprobanteEntrada } from '@/app/presentation/pages/admin/utils/estadoComprobanteEntradaUi';
import { getRecepcionCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { mensajeErrorComprasInventario } from '../../inventario/inventarioComprasMensajes';

/**
 * @param p Props del modal que determinan los datos mostrados y las acciones.
 * @returns Datos derivados, estados de envío y las acciones confirmar, anular e imprimir.
 */
export function useInventarioComprobanteEntradaModal({
  open,
  data,
  documentoSoporte,
  nombreCorporativo,
  recepcionAutomatica,
  printFooter,
  onConfirmed,
}: {
  open: boolean;
  data: RecepcionOrdenCompraResponse | null;
  documentoSoporte: DocumentoSoporte | null;
  nombreCorporativo?: string;
  recepcionAutomatica: boolean;
  printFooter?: PrintDocumentFooterConfig | null;
  onConfirmed?: (data: RecepcionOrdenCompraResponse) => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [anulacionOpen, setAnulacionOpen] = useState(false);
  const [justificacionAnulacion, setJustificacionAnulacion] = useState('');
  const [dataLocal, setDataLocal] = useState<RecepcionOrdenCompraResponse | null>(null);

  const dataUi = dataLocal ?? data;
  const orden = dataUi?.orden ?? null;
  const comprobanteContable = dataUi?.comprobanteContable ?? dataUi?.recepcion?.comprobanteContable ?? null;
  const estadoRecepcion = String(dataUi?.recepcion?.estado || '').trim().toUpperCase();
  const pendienteConfirmacion = estadoRecepcion === 'PENDIENTE_APROBACION';
  const recepcionId = getRecepcionCompraId(dataUi?.recepcion);
  const mostrarConfirmar = pendienteConfirmacion && Boolean(recepcionId);
  const mostrarAnular = Boolean(recepcionId) && estadoRecepcion !== 'ANULADA';

  // Al abrir (o llegar datos nuevos) se parte de la recepción recibida; las acciones locales la reemplazan después.
  useAjustarAlCambiar([open, data], () => { if (open) setDataLocal(data); }, { incluirMontaje: true });

  /** La acción corre en segundo plano: su resultado no sustituye a otro comprobante abierto entretanto. */
  const reemplazarSiSigueVisible = (id: string, siguiente: RecepcionOrdenCompraResponse): void => {
    setDataLocal((visible) => (getRecepcionCompraId(visible?.recepcion) === id ? siguiente : visible));
  };

  const total = useMemo(() => totalRecepcion(dataUi?.recepcion?.items ?? [], orden?.items), [dataUi, orden?.items]);
  const resumen = useMemo(() => resumenRecepcion(dataUi?.recepcion?.items ?? [], orden?.items), [dataUi, orden?.items]);

  const reporteKardex = dataUi?.reporteKardex ?? [];
  const kardexRegistrado = reporteKardex.length > 0
    || dataUi?.aplicoKardex === true
    || (dataUi?.recepcion?.items || []).some((it) => String(it.estadoKardex || '').toUpperCase() === 'CONFIRMADO');

  const confirmarComprobante = async (): Promise<void> => {
    if (!recepcionId || !mostrarConfirmar) {
      if (!recepcionId) toast.error('No se pudo identificar el comprobante de entrada.');
      return;
    }
    try {
      setConfirmando(true);
      const confirmed = await inventarioService.confirmarRecepcionOrdenCompra(recepcionId, {
        estado: recepcionAutomatica,
      });
      reemplazarSiSigueVisible(recepcionId, confirmed);
      onConfirmed?.(confirmed);
      toast.success(
        confirmed?.msg
        || (recepcionAutomatica
          ? 'Comprobante confirmado. Comprobante contable y kardex registrados.'
          : 'Comprobante contable registrado. Registre la entrada física en kardex desde Movimientos.'),
      );
    } catch (error) {
      console.error('Error confirmando comprobante:', error);
      toast.error(
        mensajeErrorComprasInventario(error, 'No se pudo confirmar el comprobante de entrada.'),
        { autoClose: 10000 },
      );
    } finally {
      setConfirmando(false);
    }
  };

  const anularComprobante = async (): Promise<void> => {
    if (!recepcionId || justificacionAnulacion.trim().length < 5) {
      toast.error('Indique una justificacion de al menos 5 caracteres.');
      return;
    }
    try {
      setAnulando(true);
      const result = await inventarioService.anularRecepcionOrdenCompra(
        recepcionId,
        justificacionAnulacion.trim(),
      );
      const merged = { ...(dataUi || {}), ...result } as RecepcionOrdenCompraResponse;
      reemplazarSiSigueVisible(recepcionId, merged);
      onConfirmed?.(merged);
      setAnulacionOpen(false);
      setJustificacionAnulacion('');
      toast.success('Comprobante anulado. El kardex solo fue reversado cuando existian movimientos.');
    } catch (error) {
      toast.error(mensajeErrorComprasInventario(error, 'No se pudo anular el comprobante.'));
    } finally {
      setAnulando(false);
    }
  };

  const imprimirComprobante = (): void => {
    if (!dataUi || !orden) return;
    imprimirComprobanteEntrada({
      dataUi,
      orden,
      documentoSoporte,
      nombreCorporativo,
      printFooter,
      comprobanteContable,
      estadoComprobante: labelEstadoComprobanteEntrada(dataUi.recepcion.estado || 'APROBADA'),
      total,
      alBloquear: () => toast.error('El navegador bloqueó la ventana de impresión.'),
    });
  };

  return {
    confirmando,
    anulando,
    anulacionOpen,
    setAnulacionOpen,
    justificacionAnulacion,
    setJustificacionAnulacion,
    dataUi,
    orden,
    comprobanteContable,
    pendienteConfirmacion,
    mostrarConfirmar,
    mostrarAnular,
    total,
    resumen,
    reporteKardex,
    kardexRegistrado,
    confirmarComprobante,
    anularComprobante,
    imprimirComprobante,
  };
}
