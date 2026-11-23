import { RotateCcw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { MONEY } from '../hooks/inventarioSkuCatalogoModalTipos';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';
import type { InventarioSkuCatalogoModalProps } from '@/app/presentation/pages/admin/components/hooks/inventarioSkuCatalogoModalTipos';

type Props = Pick<InventarioSkuCatalogoModalEstado, 'refocarInputFiltro' | 'confirmReactivar' | 'setConfirmReactivar' | 'reactivando' | 'setReactivando'> & Pick<InventarioSkuCatalogoModalProps, 'onReactivarSku'>;

/** Sección de catálogo SKU de inventario (InventarioSkuReactivarAlert); solo pinta con el estado que le entrega `useInventarioSkuCatalogoModal`. */
export function InventarioSkuReactivarAlert({ refocarInputFiltro, confirmReactivar, setConfirmReactivar, reactivando, setReactivando, onReactivarSku }: Props) {
  return (
      <AlertDialog
        open={Boolean(confirmReactivar)}
        onOpenChange={(isOpen) => { if (!isOpen && !reactivando) { setConfirmReactivar(null); refocarInputFiltro(); } }}
      >
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-primary" />
              Reactivar SKU
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  El SKU volverá a estar activo en inventario y disponible para movimientos, compras y ventas.
                </p>
                {confirmReactivar && (
                  <div className="space-y-3 rounded-md border border-primary/30 bg-primary/5 p-4 text-foreground">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Producto a reactivar</p>
                      <p className="mt-1 text-base font-semibold">{confirmReactivar.nombre || 'Sin nombre'}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">SKU</dt>
                        <dd className="break-all font-mono font-semibold">{confirmReactivar.sku || 'Sin SKU'}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Precio</dt>
                        <dd className="font-semibold">{MONEY.format(Number(confirmReactivar.precio || 0))}</dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reactivando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={reactivando}
              onClick={(e) => {
                e.preventDefault();
                if (!confirmReactivar || !onReactivarSku) return;
                setReactivando(true);
                void onReactivarSku(confirmReactivar).finally(() => {
                  setReactivando(false);
                  setConfirmReactivar(null);
                  refocarInputFiltro();
                });
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              {reactivando ? 'Reactivando…' : 'Reactivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
