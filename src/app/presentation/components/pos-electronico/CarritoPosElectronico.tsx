/**
 * Carrito del POS electrónico: escáner/SKU y líneas editables. Solo presentación (estado en `useVentaPosElectronico`).
 * EN: Cart of the POS electronic screen (presentation only).
 */
import { Loader2, Minus, Plus, ScanLine, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cantidadDigitadaPos, precioDigitadoPos } from '@/app/services/pos/cobroPos';
import type { RefObject } from 'react';
import type { useVentaPosElectronico } from '@/app/hooks/pos/useVentaPosElectronico';

type VentaPos = Omit<ReturnType<typeof useVentaPosElectronico>, 'scanRef'>;

const cop = (n: number): string => `$ ${n.toLocaleString('es-CO')}`;

export default function CarritoPosElectronico({ v, scanRef }: { v: VentaPos; scanRef: RefObject<HTMLInputElement | null> }): React.ReactElement {
  return (
    <Card className="lg:col-span-2">
      <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ScanLine className="h-4 w-4" /> Productos</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input ref={scanRef} autoFocus placeholder="Escanee el código de barras o digite el SKU y Enter" value={v.scan}
            onChange={(e) => v.setScan(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void v.agregarProducto(); }} />
          <Button onClick={() => { void v.agregarProducto(); }} disabled={v.buscando || !v.scan.trim()}>
            {v.buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Agregar'}
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Producto</TableHead><TableHead className="w-36">Cant.</TableHead><TableHead className="w-32">Precio</TableHead>
              <TableHead className="w-28 text-right">Subtotal</TableHead><TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {v.lineas.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Sin productos</TableCell></TableRow> : null}
            {v.lineas.map((l) => (
              <TableRow key={l.sku}>
                <TableCell>
                  <div className="font-medium">{l.nombre}</div>
                  <div className="text-xs text-muted-foreground">{l.sku} · stock {l.stockDisponible}</div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" aria-label="Restar" onClick={() => v.cambiarLinea(l.sku, { cantidad: Math.max(1, l.cantidad - 1) })}><Minus className="h-3 w-3" /></Button>
                    <Input className="h-7 w-14 px-1 text-center" type="number" min={1} value={l.cantidad} onChange={(e) => v.cambiarLinea(l.sku, { cantidad: cantidadDigitadaPos(e.target.value) })} />
                    <Button size="icon" variant="outline" className="h-7 w-7" aria-label="Sumar" onClick={() => v.cambiarLinea(l.sku, { cantidad: l.cantidad + 1 })}><Plus className="h-3 w-3" /></Button>
                  </div>
                </TableCell>
                <TableCell>
                  <Input className="h-7" type="number" min={0} value={l.precioUnitario} onChange={(e) => v.cambiarLinea(l.sku, { precioUnitario: precioDigitadoPos(e.target.value) })} />
                </TableCell>
                <TableCell className="text-right">{cop(l.cantidad * l.precioUnitario)}</TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Quitar" onClick={() => v.quitarLinea(l.sku)}><Trash2 className="h-4 w-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
