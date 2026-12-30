import { memo, useState } from 'react';
import { Copy, FileText, Loader2, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { PedidoAprobado } from '@/app/services/carrito/carritoTipos';
import { etiquetaEstadoDian, etiquetaMedioPago } from '@/app/services/carrito/facturaElectronicaEtiquetas';
import { useToastError } from '@/app/hooks/compras/useToastError';
import { formatCOP, formatFecha } from '../../hooks/pedidosAprobadosCarritoTipos';
import { useFacturaElectronicaModal } from '../../hooks/useFacturaElectronicaModal';
import { useCopiarTemporal } from '../dian-consulta/hooks/useCopiarTemporal';
import { EventoBadge, formatearFecha } from '../../DianConsultaPartes';
import { useFacturaElectronicaPdf } from '../../hooks/useFacturaElectronicaPdf';
import { BotonAyudaDian, ReglasDianConAyuda } from '@/app/presentation/components/dian/AyudaDian';
import { ayudaEstadoDian, ayudaEventoDian, reglasDeRaw } from '@/app/utils/ayudaDian';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_FACTURA_ELECTRONICA_PEDIDO } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Factura = NonNullable<PedidoAprobado['facturaElectronica']>;

/** Dato rotulado del encabezado del modal. */
function Dato({ etiqueta, children, ancho }: { etiqueta: string; children: React.ReactNode; ancho?: boolean }) {
  return (
    <div className={ancho ? 'col-span-2 space-y-0.5' : 'space-y-0.5'}>
      <p className="text-xs text-muted-foreground">{etiqueta}</p>
      <div className="text-sm">{children}</div>
    </div>
  );
}

/** CUFE con botón de copiar. */
function CufeCopiable({ cufe }: { cufe: string }) {
  const { copied, copiar } = useCopiarTemporal(cufe);
  return (
    <div className="flex items-start gap-2">
      <span className="font-mono text-xs break-all">{cufe || '—'}</span>
      {cufe ? (
        <Button type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={copiar}>
          <Copy className="h-3 w-3 mr-1" />{copied ? '¡Copiado!' : 'Copiar'}
        </Button>
      ) : null}
    </div>
  );
}

/** «Imprimir PDF» de la factura aceptada (CUFE, QR y fecha de validación DIAN). */
function ImprimirFacturaPdf({ factura }: { factura: Factura }) {
  const { imprimir, cargando, error } = useFacturaElectronicaPdf(factura.id, factura.numero);
  useToastError(error);
  if (String(factura.estadoTransmision || '').toUpperCase() !== 'ACCEPTED') {
    return <p className="text-xs text-muted-foreground">El PDF con CUFE, QR y fecha de validación se habilita cuando la DIAN acepta la factura.</p>;
  }
  return (
    <Button type="button" size="sm" onClick={() => { void imprimir(); }} disabled={cargando}>
      {cargando ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Printer className="h-4 w-4 mr-1" />}
      {cargando ? 'Generando PDF…' : 'Imprimir PDF'}
    </Button>
  );
}

/** Contenido del modal: se monta solo abierto, así el historial se pide al abrir. */
function Contenido({ pedido, factura }: { pedido: PedidoAprobado; factura: Factura }) {
  const { eventos, cargando, error } = useFacturaElectronicaModal(factura.id);
  useToastError(error);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Dato etiqueta="Estado ante la DIAN">
          <span className="flex items-center gap-1">
            <Badge variant="outline">{etiquetaEstadoDian(factura.estadoTransmision)}</Badge>
            <BotonAyudaDian ayuda={ayudaEstadoDian(factura.estadoTransmision)} etiqueta="Ayuda del estado" />
          </span>
        </Dato>
        <Dato etiqueta="Medio de pago"><span title={factura.medioPagoEtiqueta}>{etiquetaMedioPago(factura.medioPagoEtiqueta)}</span></Dato>
        <Dato etiqueta="CUFE" ancho><CufeCopiable cufe={factura.cufe} /></Dato>
        <Dato etiqueta="Cliente">
          {pedido.facturacion.nombre || '—'}
          <span className="block text-xs text-muted-foreground">{[pedido.facturacion.tipoDocumento, pedido.facturacion.numeroDocumento].filter(Boolean).join(' ')}</span>
        </Dato>
        <Dato etiqueta="Fecha del pedido">{pedido.fechaPedido ? formatFecha(pedido.fechaPedido) : '—'}</Dato>
        <Dato etiqueta="Referencia de venta">{pedido.ventaReferencia || '—'}</Dato>
        <Dato etiqueta="Total">{formatCOP(pedido.total)}</Dato>
      </div>

      <ImprimirFacturaPdf factura={factura} />

      {factura.ultimoError ? (
        <div role="alert" className="space-y-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          <p>{factura.ultimoError}</p>
          <ReglasDianConAyuda fuente={factura.ultimoError} />
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Producto</TableHead><TableHead className="text-right">Cant.</TableHead><TableHead className="text-right">Precio antes de descuentos</TableHead><TableHead className="text-right">Subtotal comercial</TableHead><TableHead className="text-right">Base sin impuestos</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {pedido.items.map((item) => (
              <TableRow key={`${item.productoId ?? item.nombre}-${item.sku ?? ''}`}>
                <TableCell>{item.nombre}<span className="block font-mono text-xs text-muted-foreground">{item.sku}</span></TableCell>
                <TableCell className="text-right">{item.cantidad}</TableCell>
                <TableCell className="text-right">{formatCOP(item.precioVentaCobrado)}</TableCell>
                <TableCell className="text-right">{formatCOP(item.subtotal)}</TableCell>
                {/* Usa la base fiscal persistida; no vuelve a sumar el IVA incluido. */}
                <TableCell className="text-right">{item.baseImponible != null ? formatCOP(item.baseImponible) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Historial ante la DIAN</p>
        {cargando ? <p className="text-xs text-muted-foreground">Cargando historial…</p> : null}
        {!cargando && !error && eventos.length === 0 ? <p className="text-xs text-muted-foreground">Aún no hay eventos de transmisión.</p> : null}
        <ul className="space-y-2">
          {eventos.map((e) => (
            <li key={e.iud} className="rounded-md border px-3 py-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1"><EventoBadge tipoEvento={e.tipoEvento} /><BotonAyudaDian ayuda={ayudaEventoDian(e.tipoEvento)} etiqueta="Ayuda del evento" /></span>
                <span className="text-muted-foreground">{formatearFecha(e.createdAt)}</span>
              </div>
              {(reglasDeRaw(e.rawResponse) || e.mensaje) ? <ReglasDianConAyuda className="mt-1" fuente={reglasDeRaw(e.rawResponse) ?? e.mensaje} /> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Botón «Ver factura electrónica» y su modal con el detalle y el historial de la DIAN. */
export const PedidosFacturaElectronicaBoton = memo(function PedidosFacturaElectronicaBoton({ pedido }: { pedido: PedidoAprobado }) {
  const [abierto, setAbierto] = useState(false);
  const factura = pedido.facturaElectronica;
  if (!factura) return null;
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setAbierto(true)}>
        <FileText className="h-4 w-4 mr-1" />Ver factura electrónica
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Factura electrónica {factura.numero}</DialogTitle></DialogHeader>
          <AyudaFlujo id="btn-ayuda-factura-electronica-pedido" tema="factura electrónica" bloques={AYUDA_FACTURA_ELECTRONICA_PEDIDO} />
          {abierto ? <Contenido pedido={pedido} factura={factura} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
});
