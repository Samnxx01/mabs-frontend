import { RotateCcw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { VentaWompiSecuenciaModalEstado } from '@/app/presentation/pages/admin/components/hooks/useVentaWompiSecuenciaModal';

type Props = Pick<VentaWompiSecuenciaModalEstado, 'filasResumen' | 'ejecutarResetTodos' | 'resetTodosConfirmOpen' | 'setResetTodosConfirmOpen' | 'procesandoTodos'>;

/** Sección de secuencias de referencia de venta (Wompi) (VentaResetTodasAlert); solo pinta con el estado que le entrega `useVentaWompiSecuenciaModal`. */
export function VentaResetTodasAlert({ filasResumen, ejecutarResetTodos, resetTodosConfirmOpen, setResetTodosConfirmOpen, procesandoTodos }: Props) {
  return (
      <AlertDialog open={resetTodosConfirmOpen} onOpenChange={(next) => !procesandoTodos && setResetTodosConfirmOpen(next)}>
        <AlertDialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto border-border bg-card text-foreground sm:w-full">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-foreground">
              <RotateCcw className="h-5 w-5 shrink-0 text-destructive" />
              Resetear todas las secuencias
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Se reiniciará el contador (contador → 0, próximo → 1) de
                  {' '}
                  <span className="font-semibold text-foreground">{filasResumen.length}</span>
                  {' '}
                  tipos en billingSecuencial. Sus emisiones
                  {' '}
                  <span className="font-semibold text-foreground">se archivan, no se borran</span>
                  , y cada reseteo queda auditado. Las facturas electrónicas que no hayan cumplido su ciclo DIAN
                  quedan sin resetear.
                </p>
                <ul className="max-h-36 overflow-auto rounded-md border border-border bg-muted px-3 py-2 text-xs">
                  {filasResumen.map((fila) => (
                    <li key={fila.codigo} className="py-0.5 font-mono text-foreground">
                      {fila.nombre}
                      {' '}
                      ·
                      {' '}
                      {fila.codigo}
                    </li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
            <AlertDialogCancel className="w-full !bg-button !text-button-foreground hover:!bg-button/90 sm:w-auto" disabled={procesandoTodos}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="h-auto min-h-10 w-full whitespace-normal break-words text-center sm:w-auto"
              disabled={procesandoTodos || filasResumen.length === 0}
              onClick={(event) => {
                event.preventDefault();
                void ejecutarResetTodos();
              }}
            >
              {procesandoTodos ? 'Reseteando...' : `Sí, resetear ${filasResumen.length} secuencias`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
