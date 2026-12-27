/** Resultado de la emisión: totales del servidor, estado DIAN, PDF (solo aceptada), XML y transmisión. */
import { Button } from '@/components/ui/button';
import { etiquetaEstadoDian } from '@/app/services/carrito/facturaElectronicaEtiquetas';
import { useFacturaEmitida } from '@/app/hooks/facturacion/useFacturaEmitida';
import { BannerError, BannerInfo } from '@/app/presentation/components/compras/CompraUi';
import { useFacturaElectronicaPdf } from '@/app/presentation/pages/admin/hooks/useFacturaElectronicaPdf';
import { motivoSinPdf, puedeTransmitir } from '@/app/utils/facturacionServicios';
import type { FacturaEmitida } from '@/app/types/facturacionServicios';

const pesos = (valor: number | null): string => (valor == null ? '—' : `$ ${valor.toLocaleString('es-CO')}`);

export default function FacturaEmitidaPanel({ factura, aviso, onNueva }: { factura: FacturaEmitida; aviso?: string | null; onNueva: () => void }): React.ReactElement {
  const f = useFacturaEmitida(factura);
  const pdf = useFacturaElectronicaPdf(factura.id, factura.numero);
  const sinPdf = motivoSinPdf(f.estado);
  return (
    <div className="space-y-3 rounded-md border border-border p-4 text-sm">
      <h2 className="text-lg font-semibold">Factura {factura.numero} emitida</h2>
      <BannerInfo tipo="warning" mensaje={aviso} />
      <p className="break-all"><strong>CUFE:</strong> <span className="font-mono text-xs">{factura.cufe || '—'}</span></p>
      <p>Subtotal: {pesos(factura.subtotal)} · Impuestos: {pesos(factura.impuestos)} · Retenciones: {pesos(factura.retenciones)} · <strong>Total: {pesos(factura.total)}</strong></p>
      <p><strong>Estado ante la DIAN:</strong> {etiquetaEstadoDian(f.estado)}</p>
      <BannerError mensaje={f.error} onReintentar={f.actualizar} />
      <BannerError mensaje={pdf.error} />
      <BannerInfo tipo="info" mensaje={sinPdf} />
      <div className="flex flex-wrap gap-2">
        {sinPdf === null ? <Button type="button" onClick={() => { void pdf.imprimir(); }} disabled={pdf.cargando}>{pdf.cargando ? 'Generando PDF…' : 'Imprimir PDF'}</Button> : null}
        <Button type="button" variant="outline" onClick={() => { void f.descargarXml(); }} disabled={!f.hayXml || f.ocupado}>Descargar XML</Button>
        {puedeTransmitir(f.estado) ? <Button type="button" variant="outline" onClick={() => { void f.transmitir(); }} disabled={f.ocupado}>Transmitir a la DIAN</Button> : null}
        <Button type="button" variant="ghost" onClick={f.actualizar} disabled={f.cargando}>{f.cargando ? 'Consultando…' : 'Actualizar estado'}</Button>
        <Button type="button" variant="secondary" onClick={onNueva} disabled={f.ocupado}>Nueva factura</Button>
      </div>
      {!f.hayXml && !f.cargando ? <p className="text-xs text-muted-foreground">El XML se habilita cuando hay un intento de transmisión con archivo conservado.</p> : null}
      {f.eventos.length > 0 ? (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {f.eventos.map((e) => <li key={e.iud}>{e.tipoEvento}{e.mensaje ? `: ${e.mensaje}` : ''}</li>)}
        </ul>
      ) : null}
    </div>
  );
}
