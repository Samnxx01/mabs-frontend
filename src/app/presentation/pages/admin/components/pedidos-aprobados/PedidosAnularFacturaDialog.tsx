/**
 * Diálogo «Anular factura»: pide el motivo y explica qué pasa (contrapartida de kardex, factura electrónica no transmitida).
 * Si la factura ya fue transmitida a la DIAN, muestra que debe crearse una nota crédito y no deja confirmar.
 * Sin lógica: el estado y las reglas llegan de `usePedidosAprobadosCarrito` y `utils/carrito/anulacionFactura`.
 * EN: Cancel-invoice dialog (presentational).
 */
import { Ban, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { PedidoAprobado } from '@/app/services/carritoService';
import { estadoAnulacion } from '@/app/utils/carrito/anulacionFactura';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ANULAR_FACTURA } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

interface Props {
  pedido: PedidoAprobado | null;
  motivo: string;
  anulando: boolean;
  onMotivo: (v: string) => void;
  onConfirmar: () => void;
  onCerrar: () => void;
}

export function PedidosAnularFacturaDialog({ pedido, motivo, anulando, onMotivo, onConfirmar, onCerrar }: Props): React.ReactElement {
  const estado = pedido ? estadoAnulacion(pedido) : null;
  return (
    <Dialog open={Boolean(pedido)} onOpenChange={(abierto) => { if (!abierto) onCerrar(); }}>
      <DialogContent className="max-w-lg bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Ban className="h-5 w-5" />Anular factura {pedido?.invoiceNumber || ''}</DialogTitle>
          <DialogDescription>{estado?.aviso}</DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-anular-factura" tema="anular factura" bloques={AYUDA_ANULAR_FACTURA} />
        {estado?.requiereNotaCredito ? (
          <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Esta factura existe ante la DIAN. Para corregirla cree una nota crédito electrónica; la anulación interna no está permitida.</p>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="motivo-anulacion">Motivo de la anulación *</Label>
            <Textarea id="motivo-anulacion" rows={3} maxLength={300} value={motivo} onChange={(e) => onMotivo(e.target.value)} placeholder="Ej.: el cliente desistió de la compra antes de transmitir" />
            <p className="text-xs text-muted-foreground">Queda registrado quién anuló, cuándo, desde qué IP y los movimientos de kardex reversados.</p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={anulando} onClick={onCerrar}>Cerrar</Button>
          {estado?.requiereNotaCredito ? null : (
            <Button variant="destructive" disabled={anulando} onClick={onConfirmar}>{anulando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Anular y reversar kardex</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
