import { toast } from 'react-toastify';
import { Copy, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { useWompiResponseAuditoria } from '../../hooks/useWompiResponseAuditoria';

type Props = Pick<ReturnType<typeof useWompiResponseAuditoria>, 'abierto' | 'cargando' | 'error' | 'detalle' | 'json' | 'cerrar'>;

/** Visor de la respuesta de Wompi de una auditoría de pago; solo pinta el estado que entrega `useWompiResponseAuditoria`. */
export function PedidosWompiResponseDialog({ abierto, cargando, error, detalle, json, cerrar }: Props) {
  return (
    <Dialog open={abierto} onOpenChange={(valor) => { if (!valor) cerrar(); }}>
      <DialogContent className="flex max-h-[88vh] w-[calc(100vw-1rem)] max-w-3xl flex-col overflow-hidden bg-card p-4 text-card-foreground sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle>Respuesta de Wompi</DialogTitle>
          <DialogDescription>
            {detalle ? `Referencia ${detalle.referenciaPersonalizada || '—'} · Transacción ${detalle.transactionId || '—'} · Estado ${detalle.estado || '—'}` : 'Datos devueltos por Wompi para esta auditoría de pago.'}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border bg-muted/40 p-3">
          {cargando && <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin" />}
          {!cargando && error && <p className="text-sm text-destructive">{error}</p>}
          {!cargando && !error && detalle && !json && <p className="text-sm text-muted-foreground">Esta auditoría no guardó respuesta de Wompi.</p>}
          {!cargando && json && <pre className="whitespace-pre-wrap break-all font-mono text-xs">{json}</pre>}
        </div>
        {json && (
          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => {
              void navigator.clipboard.writeText(json)
                .then(() => toast.success('Respuesta copiada'))
                .catch(() => toast.error('No se pudo copiar la respuesta'));
            }}><Copy className="mr-2 h-4 w-4" />Copiar JSON</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
