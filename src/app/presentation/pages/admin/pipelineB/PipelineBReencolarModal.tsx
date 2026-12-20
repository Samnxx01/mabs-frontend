import React, { useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useConsumidorModal } from '@/app/hooks/comisiones/useConsumidorModal';
import { useReencolarPipelineB } from '@/app/hooks/comisiones/useReencolarPipelineB';

/** Botón de la barra superior y confirmación del reencolado de comisiones Pipeline B. */
export default function PipelineBReencolarModal({ disabled, onReencolado }: {
  disabled: boolean; onReencolado: () => void;
}): React.ReactElement {
  const [abierto, setAbierto] = useState(false);
  const { listo, aviso } = useConsumidorModal('PipelineBReencolarModal', abierto);
  const { reencolando, reencolar } = useReencolarPipelineB();
  const confirmar = async () => {
    if (!await reencolar()) return;
    setAbierto(false);
    onReencolado();
  };

  return (
    <>
      <Button
        className="gap-2 bg-info text-button-foreground hover:bg-info"
        onClick={() => setAbierto(true)}
        disabled={disabled || reencolando}
      >
        {reencolando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
        Reencolar
      </Button>
      <AlertDialog
        open={abierto}
        onOpenChange={(open) => {
          if (!reencolando) setAbierto(open);
        }}
      >
        <AlertDialogContent className="max-w-md border-info/80 bg-background shadow-xl sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-info/10 text-foreground">
              <RotateCcw className="h-5 w-5" />
            </AlertDialogMedia>
            <AlertDialogTitle className="text-lg font-semibold text-foreground">
              Reencolar comisiones Pipeline B
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-left text-sm text-foreground">
                <p>
                  Se evaluarán ventas con pago <strong className="font-medium text-foreground">APPROVED</strong> sin comisión o con una distribución pendiente sin vouchers.
                </p>
                {aviso ? <p role="alert" className="text-destructive">{aviso}</p> : null}
                <ul className="list-disc space-y-1.5 pl-5 text-foreground">
                  <li>Hasta <strong className="font-medium text-foreground">50</strong> auditorías por ejecución</li>
                  <li>Backfill de <code className="rounded bg-muted px-1 text-xs">origenComision</code> cuando aplique</li>
                  <li>Reutiliza venta, auditoría, reglas, comprador, referidor y consecutivo existentes</li>
                  <li>Dispara únicamente vouchers faltantes y evita duplicados</li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="border-t border-info/10 bg-info/40">
            <AlertDialogCancel disabled={reencolando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!listo || reencolando}
              className="gap-2 bg-info text-button-foreground hover:bg-info"
              onClick={(event) => {
                event.preventDefault();
                void confirmar();
              }}
            >
              {reencolando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reencolando...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" />
                  Confirmar reencolado
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
