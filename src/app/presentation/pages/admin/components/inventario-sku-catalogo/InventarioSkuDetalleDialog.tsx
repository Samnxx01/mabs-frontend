import { Barcode, Printer } from 'lucide-react';
import { BarcodePreview, imprimirCodigoBarrasSku } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MONEY } from '../hooks/inventarioSkuCatalogoModalTipos';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'refocarInputFiltro' | 'tieneCodigoRegistrado' | 'barcodePreview' | 'setBarcodePreview'>;

/** Sección de catálogo SKU de inventario (InventarioSkuDetalleDialog); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuDetalleDialog({ refocarInputFiltro, tieneCodigoRegistrado, barcodePreview, setBarcodePreview }: Props) {
  return (
      <Dialog
        open={Boolean(barcodePreview)}
        onOpenChange={(nextOpen) => { if (!nextOpen) { setBarcodePreview(null); refocarInputFiltro(); } }}
      >
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Barcode className="h-5 w-5" />
              Detalles del SKU
            </DialogTitle>
            <DialogDescription>
              Visualiza la etiqueta antes de imprimirla.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border bg-card p-5 text-center text-foreground">
              <p className="text-sm font-semibold">{barcodePreview?.sku || 'SKU'}</p>
              <p className="mb-1 text-xs font-medium uppercase">{barcodePreview?.nombre || 'Producto'}</p>
              <p className="mb-3 text-xs text-muted-foreground">{barcodePreview?.descripcion || barcodePreview?.descripcionCorta || ''}</p>
              <div className="mb-2 flex justify-center">
                <BarcodePreview
                  codigo={barcodePreview && tieneCodigoRegistrado(barcodePreview) ? barcodePreview.codigoBarras : undefined}
                  formato={barcodePreview && tieneCodigoRegistrado(barcodePreview) ? barcodePreview.formatoCodigoBarras : undefined}
                />
              </div>
              <div className="flex justify-center gap-4 text-xs text-muted-foreground">
                <span>Unidad: <strong>{barcodePreview?.unidadMedida || 'UNIDAD'}</strong></span>
                <span>Precio: <strong>{MONEY.format(Number(barcodePreview?.precio || 0))}</strong></span>
                <span>Tipo: <strong>{barcodePreview?.tipo || '-'}</strong></span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setBarcodePreview(null); refocarInputFiltro(); }}>
                Cerrar
              </Button>
              {barcodePreview ? (
                <Button type="button" onClick={() => imprimirCodigoBarrasSku(barcodePreview)}>
                  <Printer className="mr-2 h-4 w-4" />
                  Imprimir etiqueta
                </Button>
              ) : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>
  );
}
