/**
 * Modal para registrar la factura del proveedor a mano o anexando su PDF, ligada a una orden de compra por su número de
 * remisión o de factura electrónica. Sin lógica (§12.1): todo el estado y las reglas llegan del hook `useFacturaProveedorModal`.
 * EN: Supplier-invoice modal view (manual or attached PDF).
 */
import { FilePlus2, FileText, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { BannerError, CampoInput, CampoSelect, SkeletonFilas } from './CompraUi';
import { FilaDocumentoCompra } from './SelectorDocumentoCompraView';
import type { DocumentoCompraVista, FacturaProveedorInput, TipoReferenciaOrden } from '@/app/utils/compras/facturaProveedor';

interface Props {
  abierto: boolean;
  proveedores: Array<{ valor: string; etiqueta: string }>;
  proveedorNit: string;
  onProveedor: (nit: string) => void;
  buscar: string;
  onBuscar: (v: string) => void;
  ordenes: DocumentoCompraVista[];
  facturasDeLaOrden: DocumentoCompraVista[];
  cargando: boolean;
  errorCarga?: string | null;
  ordenSeleccionada: DocumentoCompraVista | null;
  onSeleccionarOrden: (o: DocumentoCompraVista | null) => void;
  opcionesReferencia: Array<{ valor: TipoReferenciaOrden; etiqueta: string }>;
  form: FacturaProveedorInput;
  onCambiar: (campo: keyof FacturaProveedorInput, valor: string) => void;
  modo: 'MANUAL' | 'PDF';
  onModo: (m: 'MANUAL' | 'PDF') => void;
  pdf: File | null;
  onPdf: (f: File | null) => void;
  error?: string | null;
  guardando: boolean;
  onGuardar: () => void;
  onCerrar: () => void;
  onVerPdf?: (id: string) => void;
}

/** Ficha de una orden en la lista (todas son elegibles para registrar la factura). */
const OrdenOpcion = ({ orden, activa, onElegir }: { orden: DocumentoCompraVista; activa: boolean; onElegir: () => void }) => (
  <FilaDocumentoCompra doc={{ ...orden, seleccionable: true, motivo: '' }} activo={activa} onElegir={onElegir} />
);

export default function FacturaProveedorModalView(p: Props): React.ReactElement {
  return (
    <Dialog open={p.abierto} onOpenChange={(open) => { if (!open) p.onCerrar(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FilePlus2 className="h-5 w-5 text-primary" /> Factura de proveedor</DialogTitle>
          <DialogDescription>
            Registre la factura a mano o anexe el PDF y relaciónela con la remisión o la factura electrónica de la orden de compra.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <section className="space-y-2">
            <p className="text-sm font-medium">1. Proveedor y orden de compra</p>
            <CampoSelect etiqueta="Proveedor" valor={p.proveedorNit} opciones={p.proveedores} onCambio={p.onProveedor} vacio="Todos los proveedores" />
            {p.ordenSeleccionada ? (
              <div className="flex items-start gap-2">
                <div className="flex-1"><OrdenOpcion orden={p.ordenSeleccionada} activa onElegir={() => undefined} /></div>
                <Button type="button" variant="outline" size="sm" onClick={() => p.onSeleccionarOrden(null)}>Cambiar</Button>
              </div>
            ) : (
              <div className="space-y-2 rounded-md border border-border p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={p.buscar} maxLength={60} onChange={(e) => p.onBuscar(e.target.value)} placeholder="Número de orden, remisión o factura electrónica" className="pl-9" />
                </div>
                {p.errorCarga ? <p className="text-xs text-destructive">{p.errorCarga}</p> : null}
                {p.cargando ? <SkeletonFilas filas={3} /> : p.ordenes.length === 0 ? (
                  <p className="px-1 py-2 text-xs text-muted-foreground">Este proveedor no tiene órdenes de compra que coincidan.</p>
                ) : (
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                    {p.ordenes.map((o) => <OrdenOpcion key={o.clave} orden={o} activa={false} onElegir={() => p.onSeleccionarOrden(o)} />)}
                  </div>
                )}
              </div>
            )}
            {p.facturasDeLaOrden.length ? (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                <p className="font-medium">Facturas ya registradas para esta orden:</p>
                <ul className="mt-1 space-y-1">
                  {p.facturasDeLaOrden.map((f) => (
                    <li key={f.clave} className="flex items-center justify-between gap-2">
                      <span>{f.numero} · {f.detalle}{f.totalTexto ? ` · ${f.totalTexto}` : ''}</span>
                      {f.tienePdf && p.onVerPdf ? <Button type="button" size="sm" variant="outline" onClick={() => p.onVerPdf?.(f.id)}><FileText className="mr-1 h-3 w-3" /> PDF</Button> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="space-y-2">
            <p className="text-sm font-medium">2. Datos de la factura</p>
            <div className="inline-flex rounded-md border border-border p-1" role="tablist">
              <Button type="button" size="sm" variant={p.modo === 'MANUAL' ? 'default' : 'ghost'} onClick={() => p.onModo('MANUAL')} role="tab" aria-selected={p.modo === 'MANUAL'}>Crear factura</Button>
              <Button type="button" size="sm" variant={p.modo === 'PDF' ? 'default' : 'ghost'} onClick={() => p.onModo('PDF')} role="tab" aria-selected={p.modo === 'PDF'}>Anexar PDF</Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <CampoSelect etiqueta="Se relaciona con" valor={p.form.referenciaTipo} opciones={p.opcionesReferencia} onCambio={(v) => p.onCambiar('referenciaTipo', v)} deshabilitado={!p.ordenSeleccionada} vacio={p.ordenSeleccionada ? 'Seleccione...' : 'Elija primero la orden'} />
              <CampoInput etiqueta="Número de factura" valor={p.form.numeroFactura} onCambio={(v) => p.onCambiar('numeroFactura', v)} placeholder="FE-1234" />
              <CampoInput etiqueta="Fecha de la factura" tipo="date" valor={p.form.fechaFactura} onCambio={(v) => p.onCambiar('fechaFactura', v)} />
              <CampoInput etiqueta="Valor total" tipo="number" valor={p.form.valorTotal} onCambio={(v) => p.onCambiar('valorTotal', v)} ayuda={p.ordenSeleccionada?.totalTexto ? `Total de la orden: ${p.ordenSeleccionada.totalTexto}` : undefined} />
              <div className="md:col-span-2">
                <CampoInput etiqueta="CUFE (opcional)" valor={p.form.cufe} onCambio={(v) => p.onCambiar('cufe', v)} ayuda="Si la factura es electrónica y lo tiene a la mano. Queda registrada sin validación DIAN." />
              </div>
              {p.modo === 'PDF' ? (
                <label className="flex flex-col gap-1 text-sm md:col-span-2">
                  <span className="font-medium">PDF de la factura (máx. 10 MB)</span>
                  <Input type="file" accept="application/pdf,.pdf" onChange={(e) => p.onPdf(e.target.files?.[0] ?? null)} />
                  {p.pdf ? <span className="text-xs text-muted-foreground">{p.pdf.name}</span> : null}
                </label>
              ) : null}
            </div>
          </section>

          <BannerError mensaje={p.error} />
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={p.onCerrar} disabled={p.guardando}>Cerrar</Button>
          <Button type="button" onClick={p.onGuardar} disabled={p.guardando}>
            {p.guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {p.modo === 'PDF' ? 'Registrar con PDF' : 'Registrar factura'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
