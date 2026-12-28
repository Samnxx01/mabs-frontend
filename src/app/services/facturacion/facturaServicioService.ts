/** Adaptador HTTP de `POST /api/billing/facturas-servicios` y de su vista previa `/previsualizar`. */
import { apiFetch } from '@/app/services/api';
import type { FacturaEmitida, ImpuestoVistaPrevia, SolicitudFacturaServicios, VistaPreviaFactura } from '@/app/types/facturacionServicios';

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

const texto = (valor: unknown): string => (valor == null ? '' : String(valor));
const numero = (valor: unknown): number => (Number.isFinite(Number(valor)) ? Number(valor) : 0);
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

const aImpuesto = (valor: unknown): ImpuestoVistaPrevia => {
  const i = objeto(valor);
  return { nombre: texto(i.nombre), tarifa: numero(i.tarifa), base: numero(i.base), valor: numero(i.valor), retencion: i.retencion === true };
};

/** Normaliza la respuesta 200 de la vista previa; los importes son los del servidor. */
export const aVistaPrevia = (respuesta: unknown): VistaPreviaFactura => {
  const r = objeto(respuesta);
  const d = r.data ? objeto(r.data) : r;
  const emisor = objeto(d.emisor);
  const adq = objeto(d.adquirente);
  const res = objeto(d.resolucion);
  const tot = objeto(d.totales);
  return {
    ambiente: texto(d.ambiente),
    emisor: { razonSocial: texto(emisor.razonSocial), nit: texto(emisor.nit), dv: texto(emisor.dv) },
    adquirente: {
      nombre: texto(adq.nombre), tipoDocumento: texto(adq.tipoDocumento), documento: texto(adq.documento), dv: texto(adq.dv),
      email: texto(adq.email), direccion: texto(adq.direccion), ciudad: texto(adq.ciudad),
    },
    resolucion: {
      numeroResolucion: texto(res.numeroResolucion), prefijo: texto(res.prefijo), rangoDesde: texto(res.rangoDesde),
      rangoHasta: texto(res.rangoHasta), vigenciaHasta: texto(res.vigenciaHasta).slice(0, 10),
    },
    fechaEmision: texto(d.fechaEmision),
    formaPago: d.formaPago === 'CREDITO' ? 'CREDITO' : 'CONTADO',
    fechaVencimiento: d.fechaVencimiento ? texto(d.fechaVencimiento) : null,
    medioPago: texto(d.medioPago),
    observaciones: texto(d.observaciones),
    lineas: lista(d.lineas).map((valor) => {
      const l = objeto(valor);
      return {
        codigo: texto(l.codigo), descripcion: texto(l.descripcion), cantidad: numero(l.cantidad),
        valorUnitario: numero(l.valorUnitario), subtotal: numero(l.subtotal), impuestos: lista(l.impuestos).map(aImpuesto),
      };
    }),
    impuestos: lista(d.impuestos).map(aImpuesto),
    totales: { subtotal: numero(tot.subtotal), impuestos: numero(tot.impuestos), retenciones: numero(tot.retenciones), total: numero(tot.total) },
    avisos: lista(d.avisos).map(texto).filter(Boolean),
  };
};

/** Vista previa sin efectos: mismas validaciones que la emisión, sin consecutivo ni escritura. */
export async function previsualizarFacturaServicios(solicitud: SolicitudFacturaServicios, signal?: AbortSignal): Promise<VistaPreviaFactura> {
  const res = await apiFetch('/api/billing/facturas-servicios/previsualizar', {
    method: 'POST', body: solicitud, signal, modulo: 'Factura de servicios',
  });
  return aVistaPrevia(res);
}
