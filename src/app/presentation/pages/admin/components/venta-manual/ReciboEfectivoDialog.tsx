/**
 * Modal que aparece después de confirmar una venta manual en efectivo: muestra el cambio a devolver, lo recibido, el total,
 * la factura y el token de consulta (`EF-…`) con el que se puede buscar la factura. Sin lógica: el recibo llega mapeado por
 * `utils/carrito/reciboEfectivo` desde el hook de la venta manual.
 * EN: Post-confirmation cash change (vuelto) receipt dialog.
 */
import { Copy, HandCoins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ReciboEfectivoVista } from '@/app/utils/carrito/reciboEfectivo';
import { money } from '../hooks/ventaManualModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_RECIBO_EFECTIVO } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

interface Props {
  recibo: ReciboEfectivoVista | null;
  onCerrar: () => void;
  onCopiarToken: () => void;
}

export default function ReciboEfectivoDialog({ recibo, onCerrar, onCopiarToken }: Props): React.ReactElement {
  return (
    <Dialog open={Boolean(recibo)} onOpenChange={(abierto) => { if (!abierto) onCerrar(); }}>
      <DialogContent className="max-w-md bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><HandCoins className="h-5 w-5" />Venta en efectivo confirmada</DialogTitle>
          <DialogDescription>{recibo?.facturaId ? `Factura ${recibo.facturaId} creada y Kardex descontado.` : 'Venta pagada procesada.'}</DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-recibo-efectivo" tema="venta en efectivo" bloques={AYUDA_RECIBO_EFECTIVO} />
        {recibo ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-center">
              <p className="text-sm text-muted-foreground">Cambio a devolver</p>
              <p className="text-3xl font-bold">{money.format(recibo.devolucion)}</p>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-muted-foreground">Total de la venta</dt><dd className="text-right font-medium">{money.format(recibo.total)}</dd>
              <dt className="text-muted-foreground">Efectivo recibido</dt><dd className="text-right font-medium">{money.format(recibo.efectivoRecibido)}</dd>
            </dl>
            {recibo.token ? (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Token de consulta de la factura (también sale en el comprobante)</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded border bg-muted px-2 py-1 text-xs">{recibo.token}</code>
                  <Button type="button" size="sm" variant="outline" onClick={onCopiarToken}><Copy className="mr-1 h-4 w-4" />Copiar</Button>
                </div>
              </div>
            ) : null}
            {recibo.aviso ? <p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">{recibo.aviso}</p> : null}
          </div>
        ) : null}
        <DialogFooter><Button onClick={onCerrar}>Listo</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
