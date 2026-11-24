import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Loader2, ReceiptText, RefreshCcw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { getMembresiaSeguridadFacturasMiRed } from '@/app/services/admin/vouchersRedMembresiaService';

interface Voucher {
  _id?: string;
  iud?: string;
  invoiceNumber?: string | null;
  montoFactu?: number;
  montoGanado?: number;
  porcentaje?: number;
  status?: string;
  fecha?: string;
}

interface Factura {
  _id: string;
  numeroFactura: string;
  fechaEmision: string;
  estadoFactura: string;
  subtotal: number;
  impuestos: number;
  total: number;
  moneda: string;
  metodoPago?: string | null;
  detalleImpuestos?: Array<{ codigo?: string; nombre?: string; tarifa?: number; base?: number; valor?: number; baseCalculo?: string; incluidoEnPrecio?: boolean }>;
  vouchers?: Voucher[];
}

interface NodoRed {
  usuario: { id: string; nombre?: string | null; apellido?: string | null; correo?: string | null };
  nivel: number;
  facturas: Factura[];
  vouchersHistoricos: Voucher[];
  referidos: NodoRed[];
}

interface RespuestaRed {
  resumen: { totalReferidos: number; totalFacturas: number; totalVouchers: number };
  arbol: NodoRed[];
  facturas: Factura[];
  paginacion: { pagina: number; limite: number; total: number; paginas: number };
}

const dinero = (valor: number, moneda = 'COP') =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda, maximumFractionDigits: 2 }).format(Number(valor || 0));

function FacturaDetalle({ factura }: { factura: Factura }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/70 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold">{factura.numeroFactura}</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">{factura.estadoFactura}</span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {factura.fechaEmision ? new Date(factura.fechaEmision).toLocaleString('es-CO') : 'Sin fecha'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div><p className="text-muted-foreground">Base</p><p className="font-medium">{dinero(factura.subtotal, factura.moneda)}</p></div>
        <div><p className="text-muted-foreground">IVA incluido</p><p className="font-medium">{dinero(factura.impuestos, factura.moneda)}</p></div>
        <div><p className="text-muted-foreground">Total cobrado</p><p className="font-semibold">{dinero(factura.total, factura.moneda)}</p></div>
      </div>
      {!!factura.detalleImpuestos?.length && (
        <div className="rounded-md border border-border/50 bg-muted/20 p-2 text-xs">
          <p className="mb-1 font-semibold">Regla contable aplicada</p>
          {factura.detalleImpuestos.map((regla, indice) => (
            <div key={[regla.codigo || regla.nombre || 'regla', indice].join('-')} className="grid gap-1 sm:grid-cols-4">
              <span>{regla.nombre || regla.codigo || 'Impuesto'}</span>
              <span>{Number(regla.tarifa || 0)}%</span>
              <span>Base: {dinero(Number(regla.base || 0), factura.moneda)}</span>
              <span>{regla.incluidoEnPrecio ? 'Incluido en el precio' : 'Adicionado al precio'}</span>
            </div>
          ))}
        </div>
      )}
      {!!factura.vouchers?.length && (
        <div className="border-t border-border/50 pt-2">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Vouchers vinculados</p>
          {factura.vouchers.map((voucher) => (
            <div key={voucher._id || voucher.iud} className="flex justify-between text-xs">
              <span>{voucher.status || 'pendiente'} · {Number(voucher.porcentaje || 0)}%</span>
              <span>{dinero(Number(voucher.montoGanado || 0))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NodoReferido({ nodo }: { nodo: NodoRed }) {
  const [abierto, setAbierto] = useState(true);
  const nombre = [nodo.usuario.nombre, nodo.usuario.apellido].filter(Boolean).join(' ') || 'Referido';

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setAbierto((actual) => !actual)}
        className="flex w-full items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-left hover:bg-muted/30"
      >
        {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        <Users className="h-4 w-4 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold">{nombre}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{nodo.usuario.correo || 'Sin correo'} · Nivel {nodo.nivel}</span>
        </span>
        <span className="text-[10px] text-muted-foreground">{nodo.facturas.length} factura(s)</span>
      </button>

      {abierto && (
        <div className="ml-4 space-y-2 border-l border-border/70 pl-3">
          {nodo.facturas.map((factura) => <FacturaDetalle key={factura._id} factura={factura} />)}
          {!nodo.facturas.length && <p className="py-2 text-xs text-muted-foreground">Este referido aún no tiene facturas de membresía.</p>}
          {!!nodo.vouchersHistoricos.length && (
            <div className="rounded-lg border border-dashed border-border p-3">
              <p className="text-[10px] font-semibold uppercase text-muted-foreground">Vouchers históricos sin factura enlazada</p>
              {nodo.vouchersHistoricos.filter((v) => !v.invoiceNumber).map((voucher) => (
                <div key={voucher._id || voucher.iud} className="mt-1 flex justify-between text-xs">
                  <span>{voucher.status || 'pendiente'}</span>
                  <span>{dinero(Number(voucher.montoGanado || 0))}</span>
                </div>
              ))}
            </div>
          )}
          {nodo.referidos.map((hijo) => <NodoReferido key={hijo.usuario.id} nodo={hijo} />)}
        </div>
      )}
    </div>
  );
}

export default function VouchersRedMembresia() {
  const [data, setData] = useState<RespuestaRed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getMembresiaSeguridadFacturasMiRed();
      setData(response?.data || null);
    } catch (err: any) {
      setError(err?.message || 'No fue posible consultar los vouchers de tu red.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);
  // Sin polling: se vuelve a consultar cuando el servidor avisa (socket) de un cambio en comisiones/red del usuario.
  useComisionesRealtime(() => cargar());

  return (
    <Card className="border border-border/60 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm"><ReceiptText className="h-4 w-4" /> Vouchers de mi red</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Facturas de membresía, vouchers y reglas contables de tus referidos y de todo su subárbol, actualizadas automáticamente.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void cargar()} disabled={loading}>
          <RefreshCcw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Actualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando red...</div>}
        {!loading && error && <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</div>}
        {!loading && data && (
          <Fragment>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">Referidos</p><p className="text-lg font-semibold">{data.resumen.totalReferidos}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">Facturas</p><p className="text-lg font-semibold">{data.resumen.totalFacturas}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-[10px] text-muted-foreground">Vouchers</p><p className="text-lg font-semibold">{data.resumen.totalVouchers}</p></div>
            </div>
            {!data.arbol.length
              ? <p className="py-8 text-center text-xs text-muted-foreground">Aún no tienes referidos con vouchers o facturas.</p>
              : <div className="space-y-3">{data.arbol.map((nodo) => <NodoReferido key={nodo.usuario.id} nodo={nodo} />)}</div>}
          </Fragment>
        )}
      </CardContent>
    </Card>
  );
}