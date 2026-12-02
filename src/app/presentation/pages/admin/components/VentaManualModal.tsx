import Precarga from '@/app/presentation/components/common/Precarga';
import VentaWompiSecuenciaModal from './VentaWompiSecuenciaModal';
import React from 'react';
import { Check, ChevronsUpDown, Copy, ExternalLink, Loader2, Plus, ReceiptText, Search, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useVentaManualModal } from './hooks/useVentaManualModal';
import { Props, idProducto, money, nombreCortoMetodoPago, esDocumentoEmpresa } from './hooks/ventaManualModalTipos';

export default function VentaManualModal(props: Props): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    ciudades,
    tiposDocumentoDisponibles,
    validacionDocumento,
    stockSku,
    productosConStock,
    detalle,
    previewPorProducto,
    total,
    guardar,
    secuenciaSeleccionada,
    numeroProximo,
    recargarSecuencias,
    metodosPago,
    metodoPagoCodigo,
    setMetodoPagoCodigo,
    configSecuenciasOpen,
    setConfigSecuenciasOpen,
    secuenciasFactura,
    facturaCodigoConfig,
    setFacturaCodigoConfig,
    departamentos,
    tiposDocumento,
    buscandoTercero,
    terceroEncontrado,
    setTerceroEncontrado,
    lineas,
    setLineas,
    loading,
    saving,
    pipelineB,
    setPipelineB,
    pagoYaRecibido,
    setPagoYaRecibido,
    busquedasProducto,
    setBusquedasProducto,
    selectorProductoAbierto,
    setSelectorProductoAbierto,
    sponsorUserId,
    setSponsorUserId,
    referidoresBypass,
    cargandoReferidores,
    preview,
    calculandoImpuestos,
    enlacePago,
    cliente,
    setCliente,
  } = useVentaManualModal(props);

  return <Dialog open={open} onOpenChange={(value) => !saving && onOpenChange(value)}>
    <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto bg-background text-foreground">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5" />Generar factura manual</DialogTitle>
        <DialogDescription>Valida existencias y genera un enlace de pago. La factura y el descuento de inventario se ejecutan solo con pago APPROVED.</DialogDescription></DialogHeader>
      {enlacePago && <section className="space-y-3 rounded-lg border border-primary/30 bg-card p-4">
        <div><h3 className="font-semibold">Portal de pago generado</h3><p className="text-xs text-muted-foreground">Referencia: {enlacePago.referencia}. Comparte este enlace con el cliente; la factura permanecerá pendiente hasta recibir APPROVED.</p></div>
        <Input readOnly value={enlacePago.url} />
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => void navigator.clipboard.writeText(enlacePago.url).then(() => toast.success('Enlace copiado.'))}><Copy className="mr-2 h-4 w-4" />Copiar enlace</Button><Button type="button" onClick={() => window.open(enlacePago.url, '_blank', 'noopener,noreferrer')}><ExternalLink className="mr-2 h-4 w-4" />Abrir portal de pago</Button></div>
      </section>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin" /></div> : <div className="space-y-5">
        <section className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><Label>Tipo persona</Label><Select value={cliente.tipoPersona} onValueChange={(v: 'NATURAL'|'JURIDICA') => { const disponibles = tiposDocumento.filter((tipo) => v === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo)); setTerceroEncontrado(false); setCliente({ ...cliente, terceroId: '', tipoPersona: v, tipoDocumento: disponibles[0]?.codigo || '' }); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="NATURAL">Natural</SelectItem><SelectItem value="JURIDICA">Jurídica</SelectItem></SelectContent></Select></div>
          <div><Label>Tipo documento *</Label><Select value={cliente.tipoDocumento} onValueChange={(value) => { setTerceroEncontrado(false); setCliente({ ...cliente, terceroId: '', tipoDocumento: value }); }}><SelectTrigger><SelectValue placeholder="Selecciona tipo" /></SelectTrigger><SelectContent>{tiposDocumentoDisponibles.map((tipo) => <SelectItem key={tipo.id || tipo.codigo} value={tipo.codigo}>{tipo.codigo} · {tipo.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Número documento *</Label><Input value={cliente.numeroDocumento} onChange={(e) => { setTerceroEncontrado(false); setCliente({ ...cliente, terceroId: '', numeroDocumento: e.target.value }); }} /><p className="mt-1 text-xs text-muted-foreground">{buscandoTercero ? <Precarga variante="linea" mensaje="Buscando cliente" /> : terceroEncontrado ? 'Cliente existente: datos cargados desde terceros.' : cliente.numeroDocumento && validacionDocumento ? 'Si el cliente no existe, se registrará en terceros al confirmar.' : ''}</p></div>
          <div><Label>{cliente.tipoPersona === 'JURIDICA' ? 'Razón social' : 'Nombre completo'} *</Label><Input value={cliente.tipoPersona === 'JURIDICA' ? cliente.razonSocial : cliente.nombreCompleto} onChange={(e) => setCliente({ ...cliente, [cliente.tipoPersona === 'JURIDICA' ? 'razonSocial' : 'nombreCompleto']: e.target.value })} /></div>
          {(['email','telefono','direccion'] as const).map((key) => <div key={key}><Label className="capitalize">{key} *</Label><Input type={key === 'email' ? 'email' : 'text'} value={cliente[key]} onChange={(e) => setCliente({ ...cliente, [key]: e.target.value })} /></div>)}
          <div><Label>Departamento *</Label><Select value={cliente.departamentoId} onValueChange={(value) => { const departamento = departamentos.find((item) => item.departamentoId === value); setCliente({ ...cliente, departamentoId: value, departamento: departamento?.nombre || '', ciudadId: '', ciudad: '' }); }}><SelectTrigger><SelectValue placeholder="Selecciona departamento" /></SelectTrigger><SelectContent>{departamentos.map((item) => <SelectItem key={item.departamentoId} value={item.departamentoId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Ciudad *</Label><Select value={cliente.ciudadId} disabled={!cliente.departamentoId} onValueChange={(value) => { const ciudad = ciudades.find((item) => item.ciudadId === value); setCliente({ ...cliente, ciudadId: value, ciudad: ciudad?.nombre || '' }); }}><SelectTrigger><SelectValue placeholder={cliente.departamentoId ? 'Selecciona ciudad' : 'Primero el departamento'} /></SelectTrigger><SelectContent>{ciudades.map((item) => <SelectItem key={item.ciudadId} value={item.ciudadId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
        </section>
        <section className="space-y-2 rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Secuencia de factura</h3><Button type="button" size="sm" variant="outline" onClick={() => setConfigSecuenciasOpen(true)}>Configurar secuencias</Button></div><div><p className="text-xs text-muted-foreground">La factura manual consumira exclusivamente el consecutivo seleccionado.</p></div>
          <div className="max-w-md"><Label>Secuencia *</Label><Select value={facturaCodigoConfig} onValueChange={setFacturaCodigoConfig}><SelectTrigger><SelectValue placeholder="Selecciona una secuencia" /></SelectTrigger><SelectContent>{secuenciasFactura.map((secuencia) => <SelectItem key={String(secuencia.codigo)} value={String(secuencia.codigo || '').toUpperCase()}>{secuencia.nombre || secuencia.codigo} · {secuencia.codigo}</SelectItem>)}</SelectContent></Select>{secuenciaSeleccionada && <div className="mt-3"><Label>Próximo consecutivo</Label><Input readOnly value={numeroProximo(secuenciaSeleccionada)} className="font-mono font-semibold" /><p className="mt-1 text-xs text-muted-foreground">Vista previa. El consecutivo se asigna al emitir la factura.</p></div>}{secuenciasFactura.length === 0 && <p className="mt-1 text-xs text-destructive">No hay secuencias activas clasificadas para facturas.</p>}</div>
        </section>
        <section className="space-y-2 rounded-lg border bg-card p-4">
          <div><h3 className="font-semibold">Metodo de pago</h3><p className="text-xs text-muted-foreground">Se muestran los metodos activos configurados en metodopagos. El catalogo asociado determina el medio DIAN.</p></div>
          <div className="max-w-md"><Label>Metodo de pago *</Label><Select value={metodoPagoCodigo} onValueChange={setMetodoPagoCodigo}><SelectTrigger><SelectValue placeholder="Selecciona un metodo de pago" /></SelectTrigger><SelectContent>{metodosPago.map((metodo) => <SelectItem key={metodo.iud || metodo._id || metodo.codigo} value={metodo.codigo} title={metodo.nombreMetodoPago}>{nombreCortoMetodoPago(metodo)}{metodo.catalogoMetodoCodigo ? ` · ${metodo.catalogoMetodoCodigo}` : ''}</SelectItem>)}</SelectContent></Select>{metodosPago.length === 0 && <p className="mt-1 text-xs text-muted-foreground">No hay metodos de pago activos configurados.</p>}</div>
        </section>
        <section className="space-y-2 rounded-lg border bg-card p-4"><div className="flex items-start gap-2"><Checkbox id="pago-recibido" checked={pagoYaRecibido} onCheckedChange={(value) => setPagoYaRecibido(value === true)} /><div><Label htmlFor="pago-recibido">El pago ya fue recibido</Label><p className="text-xs text-muted-foreground">Marcado: confirma la venta, genera la factura y descuenta Kardex ahora. Sin marcar: genera un enlace Wompi para copiar y compartir.</p></div></div></section>
        <section className="space-y-3 rounded-lg border bg-card p-4"><div className="flex items-center justify-between"><div><h3 className="font-semibold">Productos y cantidades</h3><p className="text-xs text-muted-foreground">La disponibilidad suma todas las bodegas y se vuelve a validar en backend.</p></div><Button type="button" variant="outline" size="sm" onClick={() => setLineas([...lineas, { productoId: '', cantidad: 1 }])}><Plus className="mr-1 h-4 w-4" />Agregar</Button></div>
          {detalle.map((row, index) => { const impuesto = previewPorProducto.get(row.productoId); const tarifas = impuesto?.detalleImpuestos.map((item) => `${Number(item.tarifa || 0)}%`).join(', '); return <div key={index} className="grid items-end gap-2 xl:grid-cols-[minmax(15rem,1fr)_8rem_6rem_6rem_7rem_9rem_7rem_8rem_auto]">
            <div><Label>Producto</Label><Popover open={selectorProductoAbierto === index} onOpenChange={(value) => setSelectorProductoAbierto(value ? index : null)}><PopoverTrigger asChild><Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal"><span className="truncate">{row.producto ? `${row.producto.nombre} · ${row.producto.sku}` : 'Buscar producto por nombre o SKU'}</span><ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" /></Button></PopoverTrigger><PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0"><div className="relative border-b border-border p-2"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input autoFocus className="pl-8" value={busquedasProducto[index] || ''} onChange={(e) => setBusquedasProducto((prev) => ({ ...prev, [index]: e.target.value }))} placeholder="Escribe nombre o SKU..." /></div><div className="max-h-64 overflow-y-auto p-1">{productosConStock.filter((p) => { const q = String(busquedasProducto[index] || '').trim().toLocaleLowerCase('es'); return !q || `${p.nombre} ${p.sku}`.toLocaleLowerCase('es').includes(q); }).map((p) => { const pid = idProducto(p); return <button key={pid} type="button" className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm hover:bg-muted" onClick={() => { setLineas(lineas.map((l,i) => i === index ? { ...l, productoId: pid, colorPantone: undefined } : l)); setSelectorProductoAbierto(null); setBusquedasProducto((prev) => ({ ...prev, [index]: '' })); }}><Check className={`h-4 w-4 ${row.productoId === pid ? 'opacity-100' : 'opacity-0'}`} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.nombre}</span><span className="block truncate text-xs text-muted-foreground">SKU {p.sku} · Disponible {stockSku.get(String(p.sku).toUpperCase()) || 0}</span></span></button>; })}{productosConStock.filter((p) => { const q = String(busquedasProducto[index] || '').trim().toLocaleLowerCase('es'); return !q || `${p.nombre} ${p.sku}`.toLocaleLowerCase('es').includes(q); }).length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">No hay productos con stock que coincidan.</p>}</div></PopoverContent></Popover></div>
            <div><Label>Color{row.colores.length > 0 ? ' *' : ''}</Label>{row.colores.length > 0 ? <Select value={row.colorPantone || ''} onValueChange={(value) => setLineas(lineas.map((linea, i) => i === index ? { ...linea, colorPantone: value } : linea))}><SelectTrigger className={row.faltaColor ? 'border-destructive' : ''}><SelectValue placeholder="Selecciona color" /></SelectTrigger><SelectContent>{row.colores.map((color) => <SelectItem key={color.valor} value={color.valor}><span className="inline-flex items-center gap-2"><span className="h-4 w-4 rounded-full border" style={{ backgroundColor: color.valor }} />{color.nombre || color.valor}</span></SelectItem>)}</SelectContent></Select> : <Input readOnly value="No aplica" />}</div>
            <div><Label>Disponible</Label><Input readOnly value={Number.isFinite(row.disponible) ? row.disponible : 'No aplica'} /></div>
            <div><Label>Cantidad</Label><Input type="number" min={1} className={row.excede ? 'border-destructive' : ''} value={row.cantidad} onChange={(e) => setLineas(lineas.map((l,i) => i === index ? { ...l, cantidad: Math.max(1, Number(e.target.value) || 1) } : l))} /></div>
            <div><Label>Base</Label><Input readOnly value={money.format(impuesto?.baseImponible ?? Number(row.producto?.precio || 0) * row.cantidad)} /></div>
            <div><Label>Tarifa</Label><div className="flex min-h-10 items-center rounded-md border border-input bg-background px-3 text-sm"><span className={impuesto?.aplicaImpuesto ? 'text-foreground' : 'text-muted-foreground'}>{calculandoImpuestos ? 'Calculando...' : impuesto?.aplicaImpuesto ? tarifas || 'Aplicada' : 'No aplica'}</span></div></div>
            <div><Label>Impuesto</Label><Input readOnly value={money.format(impuesto?.totalImpuestos || 0)} /></div>
            <div><Label>Total línea</Label><Input readOnly value={money.format(impuesto?.totalConImpuestos ?? Number(row.producto?.precio || 0) * row.cantidad)} /></div>
            <Button type="button" variant="ghost" size="icon" disabled={lineas.length === 1} onClick={() => setLineas(lineas.filter((_,i) => i !== index))}><Trash2 className="h-4 w-4" /></Button>
          </div>; })}
          {lineas.length >= 4 && <Button type="button" variant="outline" size="sm" onClick={() => setLineas([...lineas, { productoId: '', cantidad: 1 }])}><Plus className="mr-1 h-4 w-4" />Agregar línea</Button>}
          <div className="ml-auto w-full max-w-sm space-y-1 border-t border-border pt-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{money.format(preview?.subtotal ?? total)}</span></div><div className="flex justify-between"><span>Total impuestos</span><span>{money.format(preview?.totalImpuestos || 0)}</span></div><div className="flex justify-between text-lg font-bold"><span>Total</span><span>{money.format(total)}</span></div></div>
        </section>
        <section className="space-y-3 rounded-lg border bg-card p-4"><div className="flex items-center gap-2"><Checkbox id="pipeline-b" checked={pipelineB} onCheckedChange={(v) => { const enabled = v === true; setPipelineB(enabled); if (!enabled) setSponsorUserId(''); }} /><Label htmlFor="pipeline-b">Esta venta aplica comisión del flujo Pipeline B</Label></div>{pipelineB && <div className="max-w-xl"><Label>Referidor con política BYPASS activa *</Label><Select value={sponsorUserId} onValueChange={setSponsorUserId} disabled={cargandoReferidores}><SelectTrigger><SelectValue placeholder={cargandoReferidores ? <Precarga variante="linea" mensaje="Cargando referidores" /> : 'Selecciona un referidor elegible'} /></SelectTrigger><SelectContent>{referidoresBypass.map((referidor) => <SelectItem key={referidor.id} value={referidor.id}><span className="font-medium">{referidor.nombre}</span><span className="ml-2 text-muted-foreground">{referidor.correo} · {referidor.politica.codigo} ({referidor.politica.decision})</span></SelectItem>)}</SelectContent></Select>{!cargandoReferidores && referidoresBypass.length === 0 ? <p className="mt-1 text-xs text-muted-foreground">No hay usuarios con políticas BYPASS activas para VENTAS en Pipeline B.</p> : <p className="mt-1 text-xs text-muted-foreground">Solo se muestran usuarios autorizados por una política activa de VENTAS en Pipeline B.</p>}</div>}</section>
      </div>}
      <DialogFooter><Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>{enlacePago ? 'Cerrar' : 'Cancelar'}</Button>{!enlacePago && <Button disabled={loading || saving || calculandoImpuestos || !preview || !metodoPagoCodigo || !facturaCodigoConfig || total <= 0 || detalle.some((x) => x.excede || x.faltaColor)} onClick={() => void guardar()}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{pagoYaRecibido ? 'Confirmar pago y generar factura' : 'Generar enlace de pago'}</Button>}</DialogFooter>
      <VentaWompiSecuenciaModal open={configSecuenciasOpen} onOpenChange={setConfigSecuenciasOpen} onSaved={() => void recargarSecuencias()} />
    </DialogContent>
  </Dialog>;

}
