import { Trash2 } from 'lucide-react';
import { getProductoId } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { MONEY } from '../hooks/inventarioSkuCatalogoModalTipos';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'refocarInputFiltro' | 'handleConfirmarEliminar' | 'confirmEliminar' | 'setConfirmEliminar' | 'eliminando'>;

/** Sección de catálogo SKU de inventario (InventarioSkuEliminarAlert); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuEliminarAlert({ refocarInputFiltro, handleConfirmarEliminar, confirmEliminar, setConfirmEliminar, eliminando }: Props) {
  return (
      <AlertDialog
        open={Boolean(confirmEliminar)}
        onOpenChange={(isOpen) => { if (!isOpen && !eliminando) { setConfirmEliminar(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              {(confirmEliminar?.length ?? 0) > 1
                ? `Eliminar ${confirmEliminar?.length} SKUs`
                : 'Eliminar SKU'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {(confirmEliminar?.length ?? 0) === 1
                    ? 'Solo se puede eliminar si el SKU no tiene transacciones de inventario. Esta accion no se puede deshacer.'
                    : `Solo se eliminaran los SKU que no tengan transacciones de inventario. Esta accion no se puede deshacer.`}
                </p>
                {confirmEliminar && confirmEliminar.length === 1 && (() => {
                  const producto = confirmEliminar[0];
                  return (
                    <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-foreground">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Producto a eliminar</p>
                        <p className="mt-1 text-base font-semibold">{producto.nombre || 'Sin nombre'}</p>
                        {(producto.descripcion || producto.descripcionCorta) && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {producto.descripcion || producto.descripcionCorta}
                          </p>
                        )}
                      </div>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">SKU</dt>
                          <dd className="break-all font-mono font-semibold">{producto.sku || 'Sin SKU'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Codigo de barras</dt>
                          <dd className="break-all font-mono font-semibold">{producto.codigoBarras || 'Sin codigo'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Tipo</dt>
                          <dd className="font-semibold">{producto.tipo || '-'}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Unidad</dt>
                          <dd className="font-semibold">{producto.unidadMedida || 'UNIDAD'}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-muted-foreground">Precio</dt>
                          <dd className="text-sm font-semibold">{MONEY.format(Number(producto.precio || 0))}</dd>
                        </div>
                      </dl>
                    </div>
                  );
                })()}
                {confirmEliminar && confirmEliminar.length > 1 && (
                  <div className="max-h-52 divide-y divide-destructive/10 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5">
                    {(confirmEliminar.length > 4
                      ? confirmEliminar.slice(0, 3)
                      : confirmEliminar
                    ).map((p) => (
                      <div key={getProductoId(p)} className="flex items-center gap-3 px-3 py-2">
                        <span className="font-mono text-xs font-bold text-destructive">{p.sku || '-'}</span>
                        <span className="min-w-0 truncate text-xs text-muted-foreground">{p.nombre}</span>
                      </div>
                    ))}
                    {confirmEliminar.length > 4 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        ...y {confirmEliminar.length - 3} SKU{confirmEliminar.length - 3 !== 1 ? 's' : ''} mas
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={eliminando}
              onClick={(e) => { e.preventDefault(); void handleConfirmarEliminar(); }}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {eliminando
                ? 'Eliminando…'
                : confirmEliminar && confirmEliminar.length > 1
                  ? `Eliminar ${confirmEliminar.length} SKUs`
                  : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
