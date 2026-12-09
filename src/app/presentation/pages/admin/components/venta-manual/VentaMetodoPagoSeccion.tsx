import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type MetodoPagoPadre } from '@/app/services/metodoPagoService';
import { nombreCortoMetodoPago } from '../hooks/ventaManualModalTipos';
import AyudaVentaManual from './AyudaVentaManual';

type Props = {
  metodos: MetodoPagoPadre[];
  codigo: string;
  onCodigo: (codigo: string) => void;
  metodoEfectivo?: MetodoPagoPadre;
  pagoEnEfectivo: boolean;
  onPagoEnEfectivo: (activo: boolean) => void;
};

/** Último módulo de la factura manual: pago en efectivo o cualquier otro método activo (enlace de pago). */
export default function VentaMetodoPagoSeccion({ metodos, codigo, onCodigo, metodoEfectivo, pagoEnEfectivo, onPagoEnEfectivo }: Props) {
  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div><h3 className="font-semibold">Método de pago</h3><p className="text-xs text-muted-foreground">Se muestran los métodos activos configurados en metodopagos. El catálogo asociado determina el medio DIAN.</p></div>
        <AyudaVentaManual modulo="pago" />
      </div>
      <div className="flex items-start gap-2">
        <Checkbox id="pago-efectivo" checked={pagoEnEfectivo} disabled={!metodoEfectivo} onCheckedChange={(value) => onPagoEnEfectivo(value === true)} />
        <div>
          <Label htmlFor="pago-efectivo">Pago en efectivo</Label>
          <p className="text-xs text-muted-foreground">{metodoEfectivo
            ? 'Confirma la venta, genera la factura y descuenta Kardex ahora. Sin marcar: genera un enlace Wompi para copiar y compartir.'
            : 'No hay un método de pago en efectivo activo. Créalo en métodos de pago con código EFECTIVO.'}</p>
        </div>
      </div>
      <div className="max-w-md">
        <Label>Método de pago *</Label>
        <Select value={codigo} onValueChange={onCodigo}>
          <SelectTrigger><SelectValue placeholder="Selecciona un método de pago" /></SelectTrigger>
          <SelectContent>{metodos.map((metodo) => <SelectItem key={metodo.iud || metodo._id || metodo.codigo} value={metodo.codigo} title={metodo.nombreMetodoPago}>{nombreCortoMetodoPago(metodo)}{metodo.catalogoMetodoCodigo ? ` · ${metodo.catalogoMetodoCodigo}` : ''}</SelectItem>)}</SelectContent>
        </Select>
        {metodos.length === 0 && <p className="mt-1 text-xs text-muted-foreground">No hay métodos de pago activos configurados.</p>}
      </div>
    </section>
  );
}
