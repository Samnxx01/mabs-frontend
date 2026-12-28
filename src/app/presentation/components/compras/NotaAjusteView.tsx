/**
 * Formulario de nota de ajuste a documento soporte (emisor EMPRESA; exige la orden de compra, que sale del documento elegido
 * en el selector agrupado: orden, recepción o factura de proveedor). Sin lógica (§12.1).
 * EN: Support-document adjustment note form view.
 */
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ItemDevolucionVista } from '@/app/services/compras/devolucionCompraService';
import type { EntradaLinea, LineaOrden, ModoNotaAjuste } from '@/app/utils/compras/notaAjuste';
import LineasAjusteNota from './LineasAjusteNota';
import { BannerError, BannerInfo, CampoInput, CampoSelect, SkeletonFilas } from './CompraUi';
import SelectorDocumentoCompraView from './SelectorDocumentoCompraView';
import SelectDevolucionCompraView, { type PropsSelectDevolucion } from './SelectDevolucionCompraView';

/** Props del selector de documento de compra (todo llega del hook `useSelectorDocumentoCompra`). */
type PropsSelector = Omit<React.ComponentProps<typeof SelectorDocumentoCompraView>, 'etiqueta'>;

interface Props {
  selector: PropsSelector;
  /** Opciones del selector de devolución (hook `useDevolucionesParaNota`). */
  devolucion: Omit<PropsSelectDevolucion, 'valor' | 'onCambio'>;
  valores: { ordenCompraId: string; conceptoCodigo: string; valorGlobal: string; devolucionCompraId: string };
  conceptos: Array<{ valor: string; etiqueta: string }>;
  modo: ModoNotaAjuste;
  /** Productos de la devolución elegida (modo `DEVOLUCION`). */
  lineas: ItemDevolucionVista[];
  cargandoLineas: boolean;
  /** Productos de la orden para capturar cantidades y precios. */
  lineasOrden: LineaOrden[];
  entradas: Record<string, EntradaLinea>;
  onLinea: (sku: string, campo: keyof EntradaLinea, valor: string) => void;
  errorLineas?: string | null;
  requiereSoporte: boolean;
  onSoporte: (archivo: File | null) => void;
  error?: string | null;
  guardando: boolean;
  onCambiar: (campo: 'ordenCompraId' | 'conceptoCodigo' | 'valorGlobal' | 'devolucionCompraId', valor: string) => void;
  onCrear: () => void;
  onCerrar: () => void;
}

export default function NotaAjusteView(p: Props): React.ReactElement {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <SelectorDocumentoCompraView etiqueta="Documento de compra (orden, recepción o factura de proveedor)" {...p.selector} />
        <CampoSelect etiqueta="Concepto" valor={p.valores.conceptoCodigo} opciones={p.conceptos} onCambio={(v) => p.onCambiar('conceptoCodigo', v)} />
        {p.modo === 'GLOBAL' ? <CampoInput etiqueta="Valor del ajuste" tipo="number" valor={p.valores.valorGlobal} onCambio={(v) => p.onCambiar('valorGlobal', v)} /> : null}
        <SelectDevolucionCompraView {...p.devolucion} valor={p.valores.devolucionCompraId} onCambio={(v) => p.onCambiar('devolucionCompraId', v)} />
      </div>
      {p.modo === 'DEVOLUCION' ? (
        p.cargandoLineas ? <SkeletonFilas /> : p.lineas.length ? (
          <Table>
            <TableHeader><TableRow><TableHead>SKU</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Subtotal devuelto</TableHead></TableRow></TableHeader>
            <TableBody>
              {p.lineas.map((l) => (
                <TableRow key={l.clave}><TableCell>{l.sku}</TableCell><TableCell className="text-right">{l.cantidadTexto}</TableCell><TableCell className="text-right">{l.subtotalTexto}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <BannerInfo tipo="info" mensaje="Este concepto toma los productos de una devolución: elíjala arriba." />
      ) : null}
      {p.modo === 'PRECIO' || p.modo === 'FALTANTE' || p.modo === 'CANTIDAD' ? (
        p.cargandoLineas ? <SkeletonFilas /> : p.lineasOrden.length
          ? <LineasAjusteNota modo={p.modo} lineas={p.lineasOrden} entradas={p.entradas} onLinea={p.onLinea} />
          : <BannerInfo tipo={p.errorLineas ? 'warning' : 'info'} mensaje={p.errorLineas ?? 'Elija el documento de compra para ver sus productos.'} />
      ) : null}
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">{p.requiereSoporte ? 'Soporte (obligatorio)' : 'Soporte (opcional)'}</span>
        <input type="file" accept="image/png,image/jpeg,application/pdf" onChange={(e) => p.onSoporte(e.target.files?.[0] ?? null)} />
        <span className="text-xs text-muted-foreground">PNG, JPG o PDF de hasta 5 MB.</span>
      </label>
      <BannerError mensaje={p.error} />
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={p.onCerrar} disabled={p.guardando}>Cerrar</Button>
        <Button onClick={p.onCrear} disabled={p.guardando}>{p.guardando ? 'Creando…' : 'Crear nota de ajuste'}</Button>
      </div>
    </div>
  );
}
