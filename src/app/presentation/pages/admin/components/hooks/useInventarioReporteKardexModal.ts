// Estado y acciones del reporte de kardex.
import React from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type ComprobanteEntradaDetalle } from '@/app/services/inventarioService';
import { descargarReporteKardexCsv, imprimirReporteKardex } from '@/app/presentation/pages/admin/utils/inventarioReporteKardexExport';
import { resolveCorporateNameFromSession } from '@/lib/print/printDocument';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Carga del comprobante y exportaciones (CSV, Excel histórico e impresión) del reporte kardex.
 * @param p.recepcionId Comprobante a reportar. @param p.onOpenChange Cierra si la carga falla.
 */
export function useInventarioReporteKardexModal({ open, recepcionId, nombreCorporativo, onOpenChange }: { open: boolean; recepcionId: string | null; nombreCorporativo?: string; onOpenChange: (open: boolean) => void }) {
  const [loading, setLoading] = React.useState(false);
  const [exportandoSku, setExportandoSku] = React.useState(false);
  const [detalle, setDetalle] = React.useState<ComprobanteEntradaDetalle | null>(null);

  // Sin comprobante que reportar: limpia el detalle durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, recepcionId], () => { if (!open || !recepcionId) setDetalle(null); }, { incluirMontaje: true });
  // `onOpenChange` cambia en cada render del padre: se lee desde un ref para no repetir la petición por eso.
  const onOpenChangeRef = React.useRef(onOpenChange);
  React.useEffect(() => { onOpenChangeRef.current = onOpenChange; });
  React.useEffect(() => {
    if (!open || !recepcionId) return;
    let cancelled = false;
    const cargar = async (): Promise<void> => {
      try {
        setLoading(true);
        const data = await inventarioService.obtenerDetalleComprobanteEntrada(recepcionId);
        if (!cancelled) setDetalle(data);
      } catch (error) {
        console.error('Error cargando reporte kardex:', error);
        toast.error('No se pudo cargar el reporte de kardex.');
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

  const lineas = detalle?.reporteKardex ?? [];
  const tieneReporte = lineas.length > 0;
  const corporativo = nombreCorporativo || resolveCorporateNameFromSession() || 'Mabs by Gabs';

  const exportarCsv = (): void => {
    if (!detalle || !tieneReporte) {
      toast.info('No hay líneas de kardex para exportar.');
      return;
    }
    descargarReporteKardexCsv(detalle);
    toast.success('Reporte exportado en CSV (compatible con Excel).');
  };

  const exportarExcelSku = async (): Promise<void> => {
    const sku = lineas[0]?.sku?.trim();
    if (!sku) {
      toast.info('Seleccione un comprobante con kardex registrado.');
      return;
    }
    const bodega = lineas[0]?.bodega?.trim();
    try {
      setExportandoSku(true);
      await inventarioService.exportarKardexExcel({ sku, bodega });
      toast.success(`Kardex histórico del SKU ${sku} exportado.`);
    } catch (error) {
      console.error('Error exportando kardex SKU:', error);
      toast.error(error instanceof Error ? error.message : 'No se pudo exportar el kardex del SKU.');
    } finally {
      setExportandoSku(false);
    }
  };

  const imprimir = (): void => {
    if (!detalle || !tieneReporte) {
      toast.info('No hay líneas de kardex para imprimir.');
      return;
    }
    const ok = imprimirReporteKardex(detalle, { nombreCorporativo: corporativo });
    if (!ok) toast.error('El navegador bloqueó la ventana de impresión.');
  };

  return {
    loading,
    exportandoSku,
    detalle,
    lineas,
    tieneReporte,
    exportarCsv,
    exportarExcelSku,
    imprimir,
  };
}
