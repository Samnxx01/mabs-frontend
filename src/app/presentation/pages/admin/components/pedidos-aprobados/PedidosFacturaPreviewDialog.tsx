import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_VISTA_FACTURA } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = Pick<PedidosAprobadosCarritoEstado, 'facturaPreview' | 'setFacturaPreview'>;

/** Sección de Pedidos aprobados (PedidosFacturaPreviewDialog); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosFacturaPreviewDialog({ facturaPreview, setFacturaPreview }: Props) {
  return (
      <Dialog
        open={Boolean(facturaPreview)}
        onOpenChange={(open) => {
          if (open || !facturaPreview) return;
          URL.revokeObjectURL(facturaPreview.url);
          setFacturaPreview(null);
        }}
      >
        <DialogContent className="flex h-[90vh] w-[95vw] max-w-5xl flex-col gap-3 overflow-hidden p-4">
          <DialogHeader className="shrink-0 pr-10">
            <div className="flex items-center justify-between gap-3">
              <DialogTitle className="truncate">{facturaPreview?.nombre || 'Factura'}</DialogTitle>
              {facturaPreview ? (
                <Button asChild type="button" size="sm" variant="outline" className="shrink-0">
                  <a href={facturaPreview.url} download={facturaPreview.nombre}>
                    <Download className="h-4 w-4" />
                    Descargar
                  </a>
                </Button>
              ) : null}
            </div>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-vista-factura" tema="vista de la factura" bloques={AYUDA_VISTA_FACTURA} />
          {facturaPreview ? (
            <iframe
              className="min-h-0 w-full flex-1 rounded-md border bg-card"
              src={`${facturaPreview.url}#toolbar=0&navpanes=0`}
              title="Vista previa de factura"
            />
          ) : null}
        </DialogContent>
      </Dialog>
  );
}
