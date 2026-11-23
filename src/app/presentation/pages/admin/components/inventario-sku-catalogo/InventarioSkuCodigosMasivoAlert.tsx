import { Wand2 } from 'lucide-react';
import { getProductoId } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'refocarInputFiltro' | 'productosSeleccionados' | 'handleConfirmarGeneracion' | 'previewGeneracion' | 'setPreviewGeneracion'>;

/** Sección de catálogo SKU de inventario (InventarioSkuCodigosMasivoAlert); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuCodigosMasivoAlert({ refocarInputFiltro, productosSeleccionados, handleConfirmarGeneracion, previewGeneracion, setPreviewGeneracion }: Props) {
  return (
      <AlertDialog
        open={Boolean(previewGeneracion)}
        onOpenChange={(o) => { if (!o) { setPreviewGeneracion(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5" />
              Vista previa — Generación de códigos
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Se asignarán <strong>{previewGeneracion?.length ?? 0}</strong> códigos de barras.
                  Verifica que los SKU y códigos sean correctos antes de confirmar.
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                    {previewGeneracion?.length ?? 0} a generar
                  </span>
                  {productosSeleccionados.length > (previewGeneracion?.length ?? 0) && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
                      {productosSeleccionados.length - (previewGeneracion?.length ?? 0)} ya tienen código (se omiten)
                    </span>
                  )}
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="max-h-[40vh] overflow-auto rounded-md border text-sm">
            <table className="w-full caption-bottom">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm">
                <tr className="border-b">
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">SKU</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Producto</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Código generado</th>
                  <th className="px-3 py-2 text-left font-medium text-muted-foreground">Formato</th>
                </tr>
              </thead>
              <tbody>
                {previewGeneracion?.map(({ producto, codigoBarras, formato }, idx) => (
                  <tr
                    key={getProductoId(producto) || idx}
                    className="border-b last:border-0 odd:bg-background even:bg-muted/30"
                  >
                    <td className="px-3 py-1.5 font-mono text-xs font-semibold">{producto.sku || '-'}</td>
                    <td className="max-w-[180px] truncate px-3 py-1.5 text-xs" title={producto.nombre}>{producto.nombre}</td>
                    <td className="px-3 py-1.5 font-mono text-xs tracking-wider text-primary">{codigoBarras}</td>
                    <td className="px-3 py-1.5">
                      {formato ? (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">{formato}</span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); handleConfirmarGeneracion(); }}>
              {`Confirmar y generar ${previewGeneracion?.length ?? 0} códigos`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
