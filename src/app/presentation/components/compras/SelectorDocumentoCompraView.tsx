/**
 * Selector de documento de compra agrupado y distinguido por tipo (orden, recepción, factura de proveedor).
 * Sin lógica (§12.1): recibe los documentos ya mapeados y avisa la elección; las opciones no seleccionables muestran el motivo.
 * EN: Grouped purchase-document picker view.
 */
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SkeletonFilas } from './CompraUi';
import { TIPOS_DOCUMENTO_COMPRA, claseFacturaProveedor, type DocumentoCompraVista, type DocumentosReferencia, type TipoDocumentoCompra } from '@/app/utils/compras/facturaProveedor';

/** Insignia del tipo de documento (colores distintos por tipo). */
export function DocumentoCompraBadge({ tipo }: { tipo: TipoDocumentoCompra }): React.ReactElement {
  const t = TIPOS_DOCUMENTO_COMPRA[tipo];
  return <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${t.clase}`}>{t.etiqueta}</span>;
}

/** Fila de un documento. */
export function FilaDocumentoCompra({ doc, onElegir, activo }: { doc: DocumentoCompraVista; onElegir?: (d: DocumentoCompraVista) => void; activo?: boolean }): React.ReactElement {
  return (
    <button
      type="button"
      disabled={!doc.seleccionable || !onElegir}
      onClick={() => onElegir?.(doc)}
      title={doc.motivo || undefined}
      className={`flex w-full items-start gap-3 rounded-md border px-3 py-2 text-left text-sm transition ${activo ? 'border-primary bg-primary/5' : 'border-border bg-background'} ${doc.seleccionable ? 'hover:border-primary' : 'cursor-not-allowed opacity-60'}`}
    >
      <span className="flex shrink-0 flex-col items-start gap-1">
        <DocumentoCompraBadge tipo={doc.tipo} />
        {claseFacturaProveedor(doc) ? <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{claseFacturaProveedor(doc)}</span> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold">{doc.numero}</span>
          {doc.totalTexto ? <span className="text-xs font-medium">{doc.totalTexto}</span> : null}
        </span>
        {doc.detalle ? <span className="block truncate text-xs text-muted-foreground">{doc.detalle}</span> : null}
        {!doc.seleccionable && doc.motivo ? <span className="block text-xs text-destructive">{doc.motivo}</span> : null}
      </span>
    </button>
  );
}

interface Props {
  etiqueta: string;
  buscar: string;
  onBuscar: (v: string) => void;
  data: DocumentosReferencia;
  cargando: boolean;
  error?: string | null;
  elegido: DocumentoCompraVista | null;
  abierto: boolean;
  onAbrir: () => void;
  onElegir: (d: DocumentoCompraVista) => void;
  onLimpiar: () => void;
}

const GRUPOS: Array<{ clave: keyof DocumentosReferencia; tipo: TipoDocumentoCompra }> = [
  { clave: 'ordenes', tipo: 'ORDEN_COMPRA' },
  { clave: 'recepciones', tipo: 'RECEPCION_COMPRA' },
  { clave: 'facturas', tipo: 'FACTURA_PROVEEDOR' },
  { clave: 'facturasVenta', tipo: 'FACTURA_VENTA' },
];

export default function SelectorDocumentoCompraView(p: Props): React.ReactElement {
  const total = p.data.ordenes.length + p.data.recepciones.length + p.data.facturas.length + (p.data.facturasVenta?.length ?? 0);
  return (
    <div className="flex flex-col gap-1 text-sm md:col-span-2">
      <span className="font-medium">{p.etiqueta}</span>
      {p.elegido && !p.abierto ? (
        <div className="flex items-start gap-2">
          <div className="flex-1"><FilaDocumentoCompra doc={p.elegido} activo /></div>
          <Button type="button" variant="outline" size="sm" onClick={p.onLimpiar} aria-label="Cambiar documento"><X className="h-4 w-4" /></Button>
        </div>
      ) : (
        <div className="space-y-2 rounded-md border border-border p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={p.buscar}
              maxLength={60}
              onFocus={p.onAbrir}
              onChange={(e) => { p.onBuscar(e.target.value); p.onAbrir(); }}
              placeholder="Buscar por orden, remisión, factura electrónica, recepción, proveedor o factura de venta"
              className="pl-9"
            />
          </div>
          {p.error ? <p className="text-xs text-destructive">{p.error}</p> : null}
          {p.cargando ? <SkeletonFilas filas={3} /> : total === 0 ? (
            <p className="px-1 py-2 text-xs text-muted-foreground">No hay documentos que coincidan.</p>
          ) : (
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {GRUPOS.map(({ clave, tipo }) => (p.data[clave]?.length ? (
                <div key={clave} className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{TIPOS_DOCUMENTO_COMPRA[tipo].grupo} ({p.data[clave].length})</p>
                  {p.data[clave].map((doc) => <FilaDocumentoCompra key={doc.clave} doc={doc} onElegir={p.onElegir} activo={p.elegido?.clave === doc.clave} />)}
                </div>
              ) : null))}
            </div>
          )}
        </div>
      )}
      <span className="text-xs text-muted-foreground">La nota se registra sobre la orden de compra del documento elegido.</span>
    </div>
  );
}
