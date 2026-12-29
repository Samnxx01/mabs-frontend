/**
 * Vista previa del documento soporte calculada por el servidor: comprador (la empresa), vendedor, resolución, líneas con
 * sus tributos y totales. Las retenciones se informan y no se restan del total. Solo presentación.
 * EN: Server-computed support document preview (presentation only).
 */
import { BannerInfo, ListaMensajes } from '@/app/presentation/components/compras/CompraUi';
import { nombreTributo } from '@/app/utils/documentoSoporte';
import type { TributoSoporte, VistaPreviaSoporte } from '@/app/types/documentoSoporte';

const pesos = (valor: number): string => `$ ${valor.toLocaleString('es-CO')}`;
const tributos = (lista: TributoSoporte[]): string => lista.map((t) => `${nombreTributo(t.codigoDian)} ${t.tarifa} %: ${pesos(t.valor)}`).join(' · ');

export default function VistaPreviaDocumentoSoporte({ vista }: { vista: VistaPreviaSoporte }): React.ReactElement {
  const r = vista.resolucion;
  return (
    <div className="space-y-3 text-sm">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Comprador (quien emite el documento)</p>
          <p><strong>{vista.comprador.nombre || '—'}</strong></p>
          <p>NIT {vista.comprador.nit}{vista.comprador.dv ? `-${vista.comprador.dv}` : ''}</p>
        </div>
        <div className="rounded-md border border-border p-3">
          <p className="text-xs text-muted-foreground">Vendedor ({vista.procedencia === '11' ? 'no residente' : 'residente'})</p>
          <p><strong>{vista.vendedor.nombre || '—'}</strong></p>
          <p>Documento {vista.vendedor.nit}{vista.vendedor.dv ? `-${vista.vendedor.dv}` : ''}</p>
          <p>{[vista.vendedor.direccion, vista.vendedor.ciudad, vista.vendedor.pais].filter(Boolean).join(', ') || 'Sin dirección'}</p>
        </div>
      </div>
      <p>
        <strong>Resolución:</strong> {r.numeroResolucion || '—'} · Prefijo {r.prefijo || '—'} · Rango {r.rangoDesde}–{r.rangoHasta}
        {r.vigenciaHasta ? ` · Vigente hasta ${r.vigenciaHasta}` : ''} · Ambiente {vista.ambiente}
      </p>
      <p>
        <strong>Fecha:</strong> {vista.fecha} · <strong>Pago:</strong> {vista.formaPago === 'CREDITO' ? `Crédito, vence ${vista.fechaVencimiento ?? '—'}` : 'Contado'}
        {vista.medioPago ? ` · ${vista.medioPago}` : ''}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-border"><th className="py-1">Descripción</th><th>Fecha compra</th><th>Cant.</th><th>Valor unit.</th><th>Subtotal</th><th>Tributos</th></tr></thead>
          <tbody>
            {vista.lineas.map((l, i) => (
              <tr key={`${i}-${l.descripcion}`} className="border-b border-border align-top">
                <td className="py-1">{l.descripcion}</td>
                <td>{l.fechaCompra}</td>
                <td>{l.cantidad}</td>
                <td>{pesos(l.precioUnitario)}</td>
                <td>{pesos(l.subtotal)}</td>
                <td>{[tributos(l.impuestos), tributos(l.retenciones)].filter(Boolean).join(' · ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-right">
        Subtotal {pesos(vista.totales.subtotal)} · IVA {pesos(vista.totales.iva)} · Retenciones informadas {pesos(vista.totales.retenciones)}
        <strong className="block text-base">Total {pesos(vista.totales.total)}</strong>
      </p>
      {vista.observaciones ? <p><strong>Observaciones:</strong> {vista.observaciones}</p> : null}
      <ListaMensajes mensajes={vista.avisos} tipo="warning" />
      <BannerInfo tipo="info" mensaje="Este documento se envía a la DIAN en producción al emitirlo." />
    </div>
  );
}
