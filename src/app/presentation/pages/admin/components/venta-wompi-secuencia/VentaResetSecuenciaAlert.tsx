import { RotateCcw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { etiquetaTipo } from '../hooks/ventaWompiSecuenciaModalTipos';
import type { VentaWompiSecuenciaModalEstado } from '@/app/presentation/pages/admin/components/hooks/useVentaWompiSecuenciaModal';

type Props = Pick<VentaWompiSecuenciaModalEstado, 'codigoSeleccionadoFormulario' | 'tipoSeleccionado' | 'etiquetaSeleccionada' | 'codigoActivo' | 'prefijoTipo' | 'contadorUltimo' | 'emisionesHistoricas' | 'preview' | 'previewTrasReset' | 'ejecutarResetSecuencia' | 'reseteando' | 'resetConfirmOpen' | 'setResetConfirmOpen' | 'config'>;

/** Sección de secuencias de referencia de venta (Wompi) (VentaResetSecuenciaAlert); solo pinta con el estado que le entrega `useVentaWompiSecuenciaModal`. */
export function VentaResetSecuenciaAlert({ codigoSeleccionadoFormulario, tipoSeleccionado, etiquetaSeleccionada, codigoActivo, prefijoTipo, contadorUltimo, emisionesHistoricas, preview, previewTrasReset, ejecutarResetSecuencia, reseteando, resetConfirmOpen, setResetConfirmOpen, config }: Props) {
  return (
      <AlertDialog open={resetConfirmOpen} onOpenChange={(next) => !reseteando && setResetConfirmOpen(next)}>
        <AlertDialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto border-border bg-card text-foreground sm:w-full">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex min-w-0 flex-wrap items-center gap-2 break-words text-foreground">
              <RotateCcw className="h-5 w-5 shrink-0 text-destructive" />
              Resetear
              {' '}
              {etiquetaSeleccionada}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="min-w-0 space-y-4 break-words text-sm text-muted-foreground">
                <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
                  <p className="font-semibold">
                    Solo esta secuencia:
                    {' '}
                    {etiquetaSeleccionada}
                    {' '}
                    (
                    <span className="font-mono">{codigoSeleccionadoFormulario}</span>
                    ).
                  </p>
                  <p className="mt-1">
                    Para resetear todas las filas del resumen, usa
                    {' '}
                    <span className="font-semibold">Resetear todos</span>
                    {' '}
                    en la tabla superior.
                  </p>
                </div>

                <p>
                  Reinicia el contador de este tipo: contador queda en 0 y el próximo
                  consecutivo en 1.
                  {' '}
                  <span className="font-semibold text-foreground">
                    El histórico no se borra:
                  </span>
                  {' '}
                  las emisiones del tipo se archivan como ciclo cerrado y queda una auditoría con quién y cuándo
                  se reseteó.
                </p>

                <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                  <p>
                    <span className="font-semibold text-foreground">Tipo a resetear:</span>
                    {' '}
                    {etiquetaTipo(tipoSeleccionado || config)}
                  </p>
                  <p className="mt-1">
                    <span className="font-semibold text-foreground">Código:</span>
                    {' '}
                    <span className="font-mono">{codigoActivo || '—'}</span>
                    {' · '}
                    <span className="font-semibold text-foreground">Prefijo:</span>
                    {' '}
                    <span className="font-mono">{prefijoTipo || '—'}</span>
                  </p>
                </div>

                <div className="overflow-hidden rounded-md border border-border bg-muted/20 text-xs">
                  <div className="hidden grid-cols-2 border-b border-border bg-muted/40 px-3 py-2 font-semibold text-foreground sm:grid">
                    <span>Estado actual</span>
                    <span>Después del reset</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
                    <div className="min-w-0 space-y-2 rounded-md bg-card p-3">
                      <p className="border-b border-border pb-2 font-semibold text-foreground sm:hidden">Estado actual</p>
                      <p>
                        Contador:
                        {' '}
                        <span className="font-mono text-foreground">{contadorUltimo}</span>
                      </p>
                      <p>
                        Emisiones BD:
                        {' '}
                        <span className="font-mono text-foreground">{emisionesHistoricas}</span>
                      </p>
                      <p>
                        Próximo:
                        {' '}
                        <span className="font-mono text-foreground">{preview}</span>
                      </p>
                    </div>
                    <div className="min-w-0 space-y-2 rounded-md bg-card p-3">
                      <p className="border-b border-border pb-2 font-semibold text-foreground sm:hidden">Después del reset</p>
                      <p>
                        Contador:
                        {' '}
                        <span className="font-mono font-semibold text-foreground">0</span>
                      </p>
                      <p>
                        Emisiones BD:
                        {' '}
                        <span className="font-mono font-semibold text-foreground">0</span>
                      </p>
                      <p>
                        Próximo:
                        {' '}
                        <span className="font-mono font-semibold text-foreground">{previewTrasReset}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs">
                  Si necesitas alinear el contador con las emisiones existentes, usa
                  {' '}
                  <span className="font-semibold text-foreground">Recalcular</span>
                  {' '}
                  en lugar de resetear.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row">
            <AlertDialogCancel className="w-full !bg-button !text-button-foreground hover:!bg-button/90 sm:w-auto" disabled={reseteando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="h-auto min-h-10 w-full whitespace-normal break-words text-center sm:w-auto"
              disabled={reseteando || !codigoActivo}
              onClick={(event) => {
                event.preventDefault();
                void ejecutarResetSecuencia();
              }}
            >
              {reseteando
                ? 'Reseteando...'
                : `Sí, resetear ${etiquetaSeleccionada} (${codigoSeleccionadoFormulario})`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
