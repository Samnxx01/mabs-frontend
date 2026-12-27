/** Adaptador HTTP de `POST /api/billing/facturas-servicios`. */
import { apiFetch } from '@/app/services/api';
import type { FacturaEmitida, SolicitudFacturaServicios } from '@/app/types/facturacionServicios';

type Objeto = Record<string, unknown>;

const CODIGO_FACTURA_DUPLICADA = 'FACTURA_SERVICIO_DUPLICADA';

const objeto = (valor: unknown): Objeto => (valor && typeof valor === 'object' ? (valor as Objeto) : {});
const monto = (valor: unknown): number | null => (valor == null || Number.isNaN(Number(valor)) ? null : Number(valor));

/** Normaliza la respuesta 201: `id`, `numero`, `cufe`, totales y estado de transmisión. */
export const aFacturaEmitida = (respuesta: unknown): FacturaEmitida => {
  const r = objeto(respuesta);
  const d = r.data ? objeto(r.data) : r;
  const totales = objeto(d.totales ?? d.totals ?? d);
  const transmision = d.estadoTransmision ?? objeto(d.transmision ?? d.transmission).status ?? d.transmission ?? d.transmision;
  const id = String(d.id ?? d.iud ?? d._id ?? '');
  if (!id) throw new Error('El servidor no devolvió la factura emitida. Reintente: la clave de la factura se conserva y no se duplica.');
  return {
    id,
    numero: String(d.numero ?? d.invoiceNumber ?? ''),
    cufe: String(d.cufe ?? ''),
    subtotal: monto(totales.subtotal),
    impuestos: monto(totales.taxTotal ?? totales.impuestos),
    retenciones: monto(totales.retenciones),
    total: monto(totales.total ?? totales.grandTotal),
    estadoTransmision: typeof transmision === 'string' ? transmision : 'NOT_REQUESTED',
  };
};

/** La factura ya emitida que acompaña al 409 de llave repetida; null si el error es otro o no la trae. */
export const facturaDeDuplicada = (error: unknown): FacturaEmitida | null => {
  const e = objeto(error);
  if (e.codigo !== CODIGO_FACTURA_DUPLICADA || !e.data) return null;
  return aFacturaEmitida({ data: e.data });
};

export const esFacturaDuplicada = (error: unknown): boolean => objeto(error).codigo === CODIGO_FACTURA_DUPLICADA;

export async function emitirFacturaServicios(solicitud: SolicitudFacturaServicios): Promise<FacturaEmitida> {
  const res = await apiFetch('/api/billing/facturas-servicios', { method: 'POST', body: solicitud, modulo: 'Factura de servicios' });
  return aFacturaEmitida(res);
}
