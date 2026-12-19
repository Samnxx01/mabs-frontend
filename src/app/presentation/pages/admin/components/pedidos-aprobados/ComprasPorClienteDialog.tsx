import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Loader2, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { APPROVED_ORDERS_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { useComprasPorCliente } from '@/app/hooks/useComprasPorCliente';
import type { CanalCompras, ClienteCompras, OrdenCompras } from '@/app/services/comprasPorClienteService';
import { formatCOP } from '../../hooks/pedidosAprobadosCarritoTipos';
import CatalogosParametrizacionModal from '../CatalogosParametrizacionModal';

const fecha = (valor: string) => new Date(valor).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });

/** Productos de un cliente, del que más unidades lleva al que menos. */
function Productos({ cliente }: { cliente: ClienteCompras }) {
  if (!cliente.productos.length) return <p className="text-sm text-muted-foreground">Sus pedidos no guardaron el detalle de productos.</p>;
  return <table className="w-full text-sm">
    <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Producto</th><th>Unidades</th><th>Compras</th><th className="text-right">Valor</th></tr></thead>
    <tbody>{cliente.productos.map(p => <tr key={`${p.sku}-${p.nombre}`} className="border-t">
      <td className="py-1">{p.nombre}{p.sku && <span className="text-xs text-muted-foreground"> · {p.sku}</span>}{p.compras > 1 && <span className="ml-2 rounded-full border px-2 text-xs">Lo repite</span>}</td>
      <td>{p.unidades}</td><td>{p.compras}</td><td className="text-right">{formatCOP(p.valor)}</td>
    </tr>)}</tbody>
  </table>;
}

/** Facturas del cliente con su pago y su comprobante. */
function Facturas({ cliente, nombreCanal, onComprobante }: {
  cliente: ClienteCompras; nombreCanal: (codigo: string) => string; onComprobante: (transactionId: string) => void;
}) {
  return <table className="w-full text-sm">
    <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">Factura</th><th>Referencia de venta</th><th>Fecha</th><th>Canal</th><th>Medio de pago</th><th>Transacción</th><th className="text-right">Total</th><th className="text-right">Comprobante</th></tr></thead>
    <tbody>{cliente.facturas.map((f, indice) => <tr key={`${f.numero}-${indice}`} className="border-t">
      <td className="py-1">{f.numero || 'Sin número'}</td><td className="break-all">{f.venta || '—'}{f.estadoVenta && <span className="block text-xs text-muted-foreground">{f.estadoVenta}</span>}</td><td>{fecha(f.fecha)}</td><td>{nombreCanal(f.canal)}</td>
      <td>{[f.medioPago, f.estadoPago].filter(Boolean).join(' · ') || '—'}</td><td className="break-all">{f.transaccion || '—'}</td>
      <td className="text-right">{formatCOP(f.total)}</td>
      <td className="text-right">{f.comprobante
        ? <Button type="button" size="sm" variant="ghost" className="gap-1" aria-label={`Descargar comprobante ${f.comprobante.facturaId}`} onClick={() => onComprobante(f.comprobante!.transactionId)}><Download className="h-4 w-4" />{f.comprobante.facturaId}</Button>
        : '—'}</td>
    </tr>)}</tbody>
  </table>;
}

/** Título de un filtro que sale de catálogo, con el «+» para administrarlo. */
function TituloCatalogo({ titulo, onAdministrar }: { titulo: string; onAdministrar: () => void }) {
  return <div className="flex h-6 items-center justify-between"><Label>{titulo}</Label>
    <Button type="button" variant="outline" size="icon" className="h-6 w-6" aria-label={`Administrar catálogo ${titulo}`} title={`Administrar catálogo ${titulo}`} onClick={onAdministrar}><Plus className="h-3 w-3" /></Button>
  </div>;
}

/** Botón y ventana del reporte: ranking de clientes, sus productos, sus facturas y exportación a Excel. */
export default function ComprasPorClienteDialog() {
  const [open, setOpen] = useState(false);
  const [grupoCatalogo, setGrupoCatalogo] = useState<string | null>(null);
  const { filtros, reporte, loading, exportando, error, abierto, cambiar, consultar, irAPagina, alternar, exportar, descargarComprobante, canales, ordenes, nombreCanal, refrescarCatalogos } = useComprasPorCliente(open);
  const resumen = reporte?.resumen;
  return <>
    <GovernedButton actionId={APPROVED_ORDERS_ACTION_IDS.VIEW_CUSTOMER_PURCHASES} type="button" variant="outline" className="gap-2" onClick={() => setOpen(true)}>
      <Users className="h-4 w-4" />Compras por cliente
    </GovernedButton>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-5xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Compras por cliente</DialogTitle><DialogDescription>Cuánto compra cada cliente, qué productos lleva y cuáles repite.</DialogDescription></DialogHeader>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={e => { e.preventDefault(); consultar(); }}>
          <div className="space-y-1"><div className="flex h-6 items-center"><Label htmlFor="compras-desde">Desde</Label></div><Input id="compras-desde" type="date" value={filtros.desde} max={filtros.hasta} onChange={e => cambiar('desde', e.target.value)} /></div>
          <div className="space-y-1"><div className="flex h-6 items-center"><Label htmlFor="compras-hasta">Hasta</Label></div><Input id="compras-hasta" type="date" value={filtros.hasta} min={filtros.desde} onChange={e => cambiar('hasta', e.target.value)} /></div>
          <div className="space-y-1"><TituloCatalogo titulo="Canal" onAdministrar={() => setGrupoCatalogo('CANAL_VENTA')} /><Select value={filtros.canal} onValueChange={v => cambiar('canal', v as CanalCompras)}><SelectTrigger aria-label="Canal"><SelectValue /></SelectTrigger><SelectContent>{canales.map(c => <SelectItem key={c.codigo} value={c.codigo}>{c.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1"><TituloCatalogo titulo="Ordenar por" onAdministrar={() => setGrupoCatalogo('ORDEN_COMPRAS_CLIENTE')} /><Select value={filtros.orden} onValueChange={v => cambiar('orden', v as OrdenCompras)}><SelectTrigger aria-label="Ordenar por"><SelectValue /></SelectTrigger><SelectContent>{ordenes.map(o => <SelectItem key={o.codigo} value={o.codigo}>{o.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1"><div className="flex h-6 items-center"><Label htmlFor="compras-q">Cliente</Label></div><Input id="compras-q" maxLength={100} placeholder="Nombre, documento o correo" value={filtros.q} onChange={e => cambiar('q', e.target.value)} /></div>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-5">
            <Button type="submit" disabled={loading}>{loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Consultar</Button>
            <Button type="button" variant="outline" className="gap-2" disabled={loading || exportando || !reporte?.clientes.length} onClick={() => void exportar()}><Download className="h-4 w-4" />{exportando ? 'Generando...' : 'Exportar a Excel'}</Button>
          </div>
        </form>
        {reporte && !canales.length && <p role="alert" className="text-sm">No llegaron las opciones de catálogo. Reinicia el backend y vuelve a consultar.</p>}
        {error && <p role="alert" className="text-sm">{error}</p>}
        {loading && !reporte && <p role="status" className="text-sm">Calculando...</p>}
        {resumen && reporte && <div className="space-y-3" aria-busy={loading}>
          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[['Clientes', String(resumen.clientes)], ['Compras', String(resumen.compras)], ['Total comprado', formatCOP(resumen.total)], ['Ticket promedio', formatCOP(resumen.ticketPromedio)]]
              .map(([titulo, valor]) => <div key={titulo} className="rounded-md border p-3"><dt className="text-xs text-muted-foreground">{titulo}</dt><dd className="text-lg font-semibold">{valor}</dd></div>)}
          </dl>
          {resumen.sinIdentificar.compras > 0 && <p className="text-xs text-muted-foreground">Aparte del ranking hay {resumen.sinIdentificar.compras} ventas sin cliente identificado por {formatCOP(resumen.sinIdentificar.total)}.</p>}
          {resumen.sinDetalle > 0 && <p className="text-xs text-muted-foreground">{resumen.sinDetalle} pedidos no guardaron el detalle de productos: suman en valor, no en unidades.</p>}
          {!reporte.clientes.length ? <p className="text-sm">No hay compras con estos filtros.</p> : <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[46rem] text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="p-2">#</th><th>Cliente</th><th>Compras</th><th>Total</th><th>Ticket prom.</th><th>Unidades</th><th>Productos / repetidos</th><th>Última compra</th></tr></thead>
              <tbody>{reporte.clientes.map(cliente => <Fragment key={cliente.posicion}>
                <tr className="border-t">
                  <td className="p-2">{cliente.posicion}</td>
                  <td><button type="button" className="flex items-start gap-1 text-left" aria-expanded={abierto === cliente.posicion} onClick={() => alternar(cliente.posicion)}>
                    {abierto === cliente.posicion ? <ChevronDown className="mt-0.5 h-4 w-4 shrink-0" /> : <ChevronRight className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span><span className="block font-medium">{cliente.nombre}</span><span className="block text-xs text-muted-foreground">{[[cliente.tipoDocumento, cliente.documento].filter(Boolean).join(' '), cliente.email, cliente.telefono, cliente.ciudad, cliente.canales.map(nombreCanal).join(' y ')].filter(Boolean).join(' · ')}</span></span>
                  </button></td>
                  <td>{cliente.compras}</td><td>{formatCOP(cliente.total)}</td><td>{formatCOP(cliente.ticketPromedio)}</td><td>{cliente.unidades}</td>
                  <td>{cliente.productosDistintos} / {cliente.productosRepetidos}</td><td>{fecha(cliente.ultimaCompra)}</td>
                </tr>
                {abierto === cliente.posicion && <tr><td colSpan={8} className="space-y-4 bg-muted/40 p-3"><Productos cliente={cliente} /><Facturas cliente={cliente} nombreCanal={nombreCanal} onComprobante={transactionId => void descargarComprobante(transactionId)} /></td></tr>}
              </Fragment>)}</tbody>
            </table>
          </div>}
          {reporte.paginas > 1 && <div className="flex items-center justify-end gap-2 text-sm">
            <Button type="button" size="sm" variant="outline" disabled={loading || reporte.page <= 1} onClick={() => irAPagina(reporte.page - 1)}>Anterior</Button>
            <span>Página {reporte.page} de {reporte.paginas}</span>
            <Button type="button" size="sm" variant="outline" disabled={loading || reporte.page >= reporte.paginas} onClick={() => irAPagina(reporte.page + 1)}>Siguiente</Button>
          </div>}
        </div>}
      </DialogContent>
    </Dialog>
    {grupoCatalogo && <CatalogosParametrizacionModal open grupoInicial={grupoCatalogo}
      onOpenChange={abierto => { if (!abierto) { setGrupoCatalogo(null); refrescarCatalogos(); } }} />}
  </>;
}
