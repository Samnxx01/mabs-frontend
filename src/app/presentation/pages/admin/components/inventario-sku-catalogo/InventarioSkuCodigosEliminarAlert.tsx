import { Barcode } from 'lucide-react';
import { getProductoId } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'refocarInputFiltro' | 'handleConfirmarEliminarCodigo' | 'confirmEliminarCodigo' | 'setConfirmEliminarCodigo' | 'eliminandoCodigo'>;

/** Sección de catálogo SKU de inventario (InventarioSkuCodigosEliminarAlert); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuCodigosEliminarAlert({ refocarInputFiltro, handleConfirmarEliminarCodigo, confirmEliminarCodigo, setConfirmEliminarCodigo, eliminandoCodigo }: Props) {
  return (
      <AlertDialog
        open={Boolean(confirmEliminarCodigo)}
        onOpenChange={(isOpen) => { if (!isOpen && !eliminandoCodigo) { setConfirmEliminarCodigo(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Barcode className="h-5 w-5" />
              {(confirmEliminarCodigo?.length ?? 0) > 1
                ? `Eliminar ${confirmEliminarCodigo?.length} códigos de barras`
                : 'Eliminar código de barras'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {(confirmEliminarCodigo?.length ?? 0) === 1
                    ? 'Se eliminará el código de barras del SKU. El producto se conserva.'
                    : `Se eliminarán los códigos de barras de ${confirmEliminarCodigo?.length} SKUs. Los productos se conservan.`}
                  {' '}Esta acción no se puede deshacer.
                </p>
                {confirmEliminarCodigo && confirmEliminarCodigo.length > 0 && (
                  <div className="max-h-44 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5">
                    {(confirmEliminarCodigo.length > 4
                      ? confirmEliminarCodigo.slice(0, 3)
                      : confirmEliminarCodigo
                    ).map((p) => (
                      <div key={getProductoId(p)} className="flex items-start gap-3 border-b border-destructive/10 px-3 py-2 last:border-0">
                        <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-destructive">{p.sku || '-'}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">{p.nombre}</p>
                          <p className="font-mono text-[11px] text-muted-foreground">{p.codigoBarras || ''}</p>
                        </div>
                      </div>
                    ))}
                    {confirmEliminarCodigo.length > 4 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        …y {confirmEliminarCodigo.length - 3} código{confirmEliminarCodigo.length - 3 !== 1 ? 's' : ''} más
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); handleConfirmarEliminarCodigo(); }}
            >
              <Barcode className="mr-2 h-4 w-4" />
              {confirmEliminarCodigo && confirmEliminarCodigo.length > 1
                ? `Eliminar ${confirmEliminarCodigo.length} códigos`
                : 'Eliminar código'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
