import { mapProducto } from '@/app/services/productosService';
import Precarga from '@/app/presentation/components/common/Precarga';
import VentaMetodoPagoSeccion from './venta-manual/VentaMetodoPagoSeccion';
import AyudaVentaManual from './venta-manual/AyudaVentaManual';
import ReciboEfectivoDialog from './venta-manual/ReciboEfectivoDialog';
import React from 'react';
import { Check, ChevronsUpDown, Copy, ExternalLink, Loader2, Plus, ReceiptText, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useVentaManualModal } from './hooks/useVentaManualModal';
import { Props, idProducto, money, textoTarifas } from './hooks/ventaManualModalTipos';

export default function VentaManualModal(props: Props): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    ciudades,
    tiposDocumentoDisponibles,
    validacionDocumento,
    stockSku,
    detalle,
    previewPorProducto,
    efectivo, setEfectivo, recibido,
    total,
    guardar,
    metodosPago,
    metodoPagoCodigo,
    setMetodoPagoCodigo,
    departamentos,
    buscandoTercero,
    terceroEncontrado,
    lineas,
    loading,
    saving,
    pipelineB,
    pagoYaRecibido,
    metodoEfectivo,
    alternarPagoEfectivo,
    busquedasProducto,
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
    cambiarTipoPersona,
    cambiarTipoDocumento,
    cambiarNumeroDocumento,
    cambiarCampoCliente,
    cambiarDepartamento,
    cambiarCiudad,
    agregarLinea,
    quitarLinea,
    seleccionarProducto,
    buscarProducto,
    productosDeLinea,
    seleccionarColor,
    cambiarCantidad,
    alternarPipelineB,
    copiarEnlace,
    abrirPortalPago,
    confirmacionBloqueada,
    reciboEfectivo,
    cerrarReciboEfectivo,
    copiarTokenEfectivo,
  } = useVentaManualModal(props);
  const descuento = preview?.items.reduce((s, i) => s + (i.descuentoLinea || 0), 0) ?? 0;

  return <>
  <ReciboEfectivoDialog recibo={reciboEfectivo} onCerrar={cerrarReciboEfectivo} onCopiarToken={copiarTokenEfectivo} />
  <Dialog open={open} onOpenChange={(value) => !saving && onOpenChange(value)}>
    <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto bg-background text-foreground">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><ReceiptText className="h-5 w-5" />Generar factura manual<AyudaVentaManual modulo="general" /></DialogTitle>
        <DialogDescription>Valida existencias y cobra en efectivo o por enlace de pago. Con enlace, la factura y el descuento de inventario se ejecutan solo con pago APPROVED.</DialogDescription></DialogHeader>
      {enlacePago && <section className="space-y-3 rounded-lg border border-primary/30 bg-card p-4">
        <div><h3 className="font-semibold">Portal de pago generado</h3><p className="text-xs text-muted-foreground">Referencia: {enlacePago.referencia}. Comparte este enlace con el cliente; la factura permanecerá pendiente hasta recibir APPROVED.</p></div>
        <Input readOnly value={enlacePago.url} />
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={copiarEnlace}><Copy className="mr-2 h-4 w-4" />Copiar enlace</Button><Button type="button" onClick={abrirPortalPago}><ExternalLink className="mr-2 h-4 w-4" />Abrir portal de pago</Button></div>
      </section>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin" /></div> : <div className="space-y-5">
        <section className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-4"><h3 className="font-semibold">Datos del cliente</h3><AyudaVentaManual modulo="cliente" /></div>
          <div><Label>Tipo persona</Label><Select value={cliente.tipoPersona} onValueChange={cambiarTipoPersona}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="NATURAL">Natural</SelectItem><SelectItem value="JURIDICA">Jurídica</SelectItem></SelectContent></Select></div>
          <div><Label>Tipo documento *</Label><Select value={cliente.tipoDocumento} onValueChange={cambiarTipoDocumento}><SelectTrigger><SelectValue placeholder="Selecciona tipo" /></SelectTrigger><SelectContent>{tiposDocumentoDisponibles.map((tipo) => <SelectItem key={tipo.id || tipo.codigo} value={tipo.codigo}>{tipo.codigo} · {tipo.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Número documento *</Label><Input value={cliente.numeroDocumento} onChange={(e) => cambiarNumeroDocumento(e.target.value)} /><p className="mt-1 text-xs text-muted-foreground">{buscandoTercero ? <Precarga variante="linea" mensaje="Buscando cliente" /> : terceroEncontrado ? 'Cliente existente: datos cargados desde terceros.' : cliente.numeroDocumento && validacionDocumento ? 'Si el cliente no existe, se registrará en terceros al confirmar.' : ''}</p></div>
          <div><Label>{cliente.tipoPersona === 'JURIDICA' ? 'Razón social' : 'Nombre completo'} *</Label><Input value={cliente.tipoPersona === 'JURIDICA' ? cliente.razonSocial : cliente.nombreCompleto} onChange={(e) => cambiarCampoCliente(cliente.tipoPersona === 'JURIDICA' ? 'razonSocial' : 'nombreCompleto', e.target.value)} /></div>
          {(['email','telefono','direccion'] as const).map((key) => <div key={key}><Label className="capitalize">{key} *</Label><Input type={key === 'email' ? 'email' : 'text'} value={cliente[key]} onChange={(e) => cambiarCampoCliente(key, e.target.value)} /></div>)}
          <div><Label>Departamento *</Label><Select value={cliente.departamentoId} onValueChange={cambiarDepartamento}><SelectTrigger><SelectValue placeholder="Selecciona departamento" /></SelectTrigger><SelectContent>{departamentos.map((item) => <SelectItem key={item.departamentoId} value={item.departamentoId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Ciudad *</Label><Select value={cliente.ciudadId} disabled={!cliente.departamentoId} onValueChange={cambiarCiudad}><SelectTrigger><SelectValue placeholder={cliente.departamentoId ? 'Selecciona ciudad' : 'Primero el departamento'} /></SelectTrigger><SelectContent>{ciudades.map((item) => <SelectItem key={item.ciudadId} value={item.ciudadId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
        </section>
        <section className="space-y-3 rounded-lg border bg-card p-4"><div className="flex items-center justify-between"><div><h3 className="font-semibold">Productos y cantidades</h3><p className="text-xs text-muted-foreground">La disponibilidad suma todas las bodegas y se vuelve a validar en backend.</p></div><div className="flex gap-2"><AyudaVentaManual modulo="productos" /><Button type="button" variant="outline" size="sm" onClick={agregarLinea}><Plus className="mr-1 h-4 w-4" />Agregar</Button></div></div>
          {detalle.map((row, index) => { const impuesto = previewPorProducto.get(row.productoId); const tarifas = textoTarifas(impuesto); const opciones = productosDeLinea(index); return <div key={index} className="grid items-end gap-2 xl:grid-cols-[minmax(15rem,1fr)_8rem_6rem_6rem_7rem_9rem_7rem_8rem_auto]">
            <div><Label>Producto</Label><Popover open={selectorProductoAbierto === index} onOpenChange={(value) => setSelectorProductoAbierto(value ? index : null)}><PopoverTrigger asChild><Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal"><span className="truncate">{row.producto ? `${row.producto.nombre} · ${row.producto.sku}` : 'Buscar producto por nombre o SKU'}</span><ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" /></Button></PopoverTrigger><PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0"><div className="relative border-b border-border p-2"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input autoFocus className="pl-8" value={busquedasProducto[index] || ''} onChange={(e) => buscarProducto(index, e.target.value)} placeholder="Escribe nombre o SKU..." /></div><div className="max-h-64 overflow-y-auto p-1">{opciones.map((p) => { const pid = idProducto(p); const oferta = mapProducto(p); return <button key={pid} type="button" className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm hover:bg-muted" onClick={() => seleccionarProducto(index, pid)}><Check className={`h-4 w-4 ${row.productoId === pid ? 'opacity-100' : 'opacity-0'}`} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.nombre} {oferta.discount ? ' · Descuento ' + oferta.discount + '%' : ''}</span><span className="block truncate text-xs text-muted-foreground">SKU {p.sku} · Disponible {stockSku.get(String(p.sku).toUpperCase()) || 0}</span></span></button>; })}{opciones.length === 0 && <p className="p-4 text-center text-sm text-muted-foreground">No hay productos con stock que coincidan.</p>}</div></PopoverContent></Popover>
              {impuesto && <p className="mt-1 text-xs">Unidad {money.format(impuesto.precioUnitario)} × {row.cantidad}
                {impuesto.descuentoLinea > 0 && <strong> · Descuento de línea −{money.format(impuesto.descuentoLinea)}</strong>}
              </p>}</div>
            <div><Label>Color{row.colores.length > 0 ? ' *' : ''}</Label>{row.colores.length > 0 ? <Select value={row.colorPantone || ''} onValueChange={(value) => seleccionarColor(index, value)}><SelectTrigger className={row.faltaColor ? 'border-destructive' : ''}><SelectValue placeholder="Selecciona color" /></SelectTrigger><SelectContent>{row.colores.map((color) => <SelectItem key={color.valor} value={color.valor}><span className="inline-flex items-center gap-2"><span className="h-4 w-4 rounded-full border" style={{ backgroundColor: color.valor }} />{color.nombre || color.valor}</span></SelectItem>)}</SelectContent></Select> : <Input readOnly value="No aplica" />}</div>
            <div><Label>Disponible</Label><Input readOnly value={Number.isFinite(row.disponible) ? row.disponible : 'No aplica'} /></div>
            <div><Label>Cantidad</Label><Input type="number" min={1} className={row.excede ? 'border-destructive' : ''} value={row.cantidad} onChange={(e) => cambiarCantidad(index, e.target.value)} /></div>
            <div><Label>Base</Label><Input readOnly value={money.format(impuesto?.baseImponible ?? row.importe)} /></div>
            <div><Label>Tarifa</Label><div className="flex min-h-10 items-center rounded-md border border-input bg-background px-3 text-sm"><span className={impuesto?.aplicaImpuesto ? 'text-foreground' : 'text-muted-foreground'}>{calculandoImpuestos ? 'Calculando...' : impuesto?.aplicaImpuesto ? tarifas || 'Aplicada' : 'No aplica'}</span></div></div>
            <div><Label>Impuesto</Label><Input readOnly value={money.format(impuesto?.totalImpuestos || 0)} /></div>
            <div><Label>Total línea</Label><Input readOnly value={money.format(impuesto?.totalConImpuestos ?? row.importe)} /></div>
            <Button type="button" variant="ghost" size="icon" disabled={lineas.length === 1} onClick={() => quitarLinea(index)}><Trash2 className="h-4 w-4" /></Button>
          </div>; })}
          {lineas.length >= 4 && <Button type="button" variant="outline" size="sm" onClick={agregarLinea}><Plus className="mr-1 h-4 w-4" />Agregar línea</Button>}
          {preview && <dl className="ml-auto grid max-w-sm grid-cols-[1fr_auto] gap-1 border-t pt-3 text-sm [&>dd]:text-right">
            <dt>Antes de descuentos</dt><dd>{money.format(preview.subtotal + descuento)}</dd>
            <dt>Descuentos</dt><dd>−{money.format(descuento)}</dd>
            <dt>Subtotal</dt><dd>{money.format(preview.subtotal)}</dd>
            <dt>Base sin impuestos</dt><dd>{money.format(total - preview.totalImpuestos)}</dd>
            <dt>Impuestos</dt><dd>{money.format(preview.totalImpuestos)}</dd>
            <dt className="text-lg font-bold">Total</dt><dd className="text-lg font-bold">{money.format(total)}</dd>
          </dl>}
        </section>
        <section className="space-y-3 rounded-lg border bg-card p-4"><div className="flex items-center gap-2"><Checkbox id="pipeline-b" checked={pipelineB} onCheckedChange={alternarPipelineB} /><Label htmlFor="pipeline-b" className="flex-1">Esta venta aplica comisión del flujo Pipeline B</Label><AyudaVentaManual modulo="pipelineB" /></div>{pipelineB && <div className="max-w-xl"><Label>Referidor con política BYPASS activa *</Label><Select value={sponsorUserId} onValueChange={setSponsorUserId} disabled={cargandoReferidores}><SelectTrigger><SelectValue placeholder={cargandoReferidores ? <Precarga variante="linea" mensaje="Cargando referidores" /> : 'Selecciona un referidor elegible'} /></SelectTrigger><SelectContent>{referidoresBypass.map((referidor) => <SelectItem key={referidor.id} value={referidor.id}><span className="font-medium">{referidor.nombre}</span><span className="ml-2 text-muted-foreground">{referidor.correo} · {referidor.politica.codigo} ({referidor.politica.decision})</span></SelectItem>)}</SelectContent></Select>{!cargandoReferidores && referidoresBypass.length === 0 ? <p className="mt-1 text-xs text-muted-foreground">No hay usuarios con políticas BYPASS activas para VENTAS en Pipeline B.</p> : <p className="mt-1 text-xs text-muted-foreground">Solo se muestran usuarios autorizados por una política activa de VENTAS en Pipeline B.</p>}</div>}</section>
        <VentaMetodoPagoSeccion metodos={metodosPago} codigo={metodoPagoCodigo} onCodigo={setMetodoPagoCodigo} metodoEfectivo={metodoEfectivo} pagoEnEfectivo={pagoYaRecibido} onPagoEnEfectivo={alternarPagoEfectivo} />
        {pagoYaRecibido && <div className="flex flex-wrap items-end gap-4 rounded-lg border p-4">
          <div><Label htmlFor="efectivo-recibido">Efectivo recibido (COP) *</Label>
            <Input id="efectivo-recibido" inputMode="numeric" value={efectivo} disabled={saving}
              onChange={e => { if (/^[0-9]{0,15}$/.test(e.target.value)) setEfectivo(e.target.value); }} /></div>
          <Button type="button" variant="outline" disabled={!preview || saving} onClick={() => setEfectivo(String(total))}>Pago exacto</Button>
          {preview && efectivo && <strong role="status" className="ml-auto py-2">
            {recibido < total ? 'Faltan ' : 'Devolución '}{money.format(Math.abs(recibido - total))}
          </strong>}
        </div>}
      </div>}
      <DialogFooter><Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>{enlacePago ? 'Cerrar' : 'Cancelar'}</Button>{!enlacePago && <Button disabled={confirmacionBloqueada} onClick={() => void guardar()}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{pagoYaRecibido ? 'Confirmar efectivo y generar factura' : 'Generar enlace de pago'}</Button>}</DialogFooter>
    </DialogContent>
  </Dialog>
  </>;

}
