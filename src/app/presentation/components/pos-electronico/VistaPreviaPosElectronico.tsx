/**
 * Vista previa del tiquete POS con los importes del servidor (impuestos por reglas contables, total, cambio o faltante).
 * Solo presentación.
 * EN: Server preview of the POS document (presentation only).
 */
import { Button } from '@/components/ui/button';
import { BannerInfo } from '@/app/presentation/components/compras/CompraUi';
import { ETIQUETA_MEDIO_POS } from '@/app/utils/documentoPos';
import type { VistaPreviaPos } from '@/app/types/documentoPos';

const cop = (n: number): string => `$ ${n.toLocaleString('es-CO')}`;

export default function VistaPreviaPosElectronico({ vista, onCompletar }: { vista: VistaPreviaPos; onCompletar: (faltante: number) => void }): React.ReactElement {
  const r = vista.resolucion;
  return (
    <div className="space-y-3 text-sm">
      <div className="grid gap-2 md:grid-cols-2">
        <p><span className="text-muted-foreground">Emisor:</span> {vista.emisor.razonSocial} · NIT {vista.emisor.nit}</p>
        <p><span className="text-muted-foreground">Cliente:</span> {vista.comprador.nombre} · {vista.comprador.numero}</p>
        <p><span className="text-muted-foreground">Caja:</span> {vista.caja.codigo} — {vista.caja.nombre}</p>
        <p><span className="text-muted-foreground">Resolución POS:</span> {r.numeroResolucion} · {r.prefijo}{r.rangoDesde}–{r.prefijo}{r.rangoHasta}{r.vigenciaHasta ? ` · vence ${r.vigenciaHasta}` : ''}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-border"><th className="py-1">Producto</th><th>Cant.</th><th>Precio</th><th>Impuestos</th><th className="text-right">Subtotal</th></tr></thead>
          <tbody>
            {vista.lineas.map((l) => (
              <tr key={l.codigo} className="border-b border-border">
                <td className="py-1">{l.descripcion}</td>
                <td>{l.cantidad}</td>
                <td>{cop(l.precioUnitario)}</td>
                <td>{l.impuestos.length ? l.impuestos.map((i) => `${i.nombre} ${i.tarifa}%: ${cop(i.valor)}`).join(' · ') : 'Sin impuestos'}</td>
                <td className="text-right">{cop(l.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ml-auto max-w-xs space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><span>{cop(vista.totales.subtotal)}</span></p>
        {vista.totales.iva ? <p className="flex justify-between"><span>IVA</span><span>{cop(vista.totales.iva)}</span></p> : null}
        {vista.totales.inc ? <p className="flex justify-between"><span>INC</span><span>{cop(vista.totales.inc)}</span></p> : null}
        {vista.totales.ica ? <p className="flex justify-between"><span>ICA</span><span>{cop(vista.totales.ica)}</span></p> : null}
        <p className="flex justify-between text-base font-semibold"><span>Total</span><span>{cop(vista.totales.total)}</span></p>
        {vista.pagos.map((p, i) => <p key={i} className="flex justify-between text-xs"><span>{ETIQUETA_MEDIO_POS[p.medio] ?? p.medio}</span><span>{cop(p.valor)}</span></p>)}
        <p className="flex justify-between"><span>Cambio</span><span>{cop(vista.cambio)}</span></p>
      </div>
      {vista.faltante > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive p-2 text-destructive">
          <span>Faltan {cop(vista.faltante)} para cubrir el total con impuestos.</span>
          <Button type="button" size="sm" variant="outline" onClick={() => onCompletar(vista.faltante)}>Completar en efectivo</Button>
        </div>
      ) : null}
      {vista.avisos.map((a) => <BannerInfo key={a} tipo="info" mensaje={a} />)}
    </div>
  );
}
