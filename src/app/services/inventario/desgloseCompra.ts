/**
 * Desgloses y totales de órdenes de compra y comprobantes de entrada. Funciones puras extraídas de sus modales sin
 * cambiar las fórmulas: lo persistido en la línea manda sobre lo calculado.
 */
import { descuentoMontoLinea, subtotalLineaComprobanteEntrada, subtotalLineaRecepcion } from './ordenCompraLineaCalculo';
import type { InventarioOrdenCompra } from '@/app/services/inventarioService';

type LineaOrden = InventarioOrdenCompra['items'][number];

export interface ItemRecepcion { sku: string; cantidadRecibida: number; costoUnitario: number; subtotal?: number }

/** Desglose de una línea de orden. */
export const desgloseLinea = (line: LineaOrden) => {
  const subtotalBruto = Math.max(0, (Number(line.cantidadOrdenada) || 0) * (Number(line.costoUnitario) || 0));
  const descuento = descuentoMontoLinea(subtotalBruto, line);
  const baseCalculada = Math.max(0, subtotalBruto - descuento);
  const baseImpuestoPersistida = Number(line.baseImpuestoAlGuardar);
  const baseImpuesto = Number.isFinite(baseImpuestoPersistida) && baseImpuestoPersistida >= 0
    ? baseImpuestoPersistida
    : baseCalculada;
  const tarifa = Number(line.tarifaReglaAlGuardar ?? line.impuestoPorcentaje ?? 0) || 0;
  const impuestoPersistido = Number(line.impuestos);
  const impuesto = Number.isFinite(impuestoPersistido) && impuestoPersistido >= 0
    ? impuestoPersistido
    : Math.max(0, baseImpuesto * (tarifa / 100) + Number(line.montoFijoReglaAlGuardar || 0));
  const totalLinea = Math.max(0, subtotalBruto - descuento + impuesto);
  return { subtotalBruto, descuento, baseImpuesto, tarifa, impuesto, totalLinea };
};

/** Monto de descuento de una línea (0 si no tiene). */
export const descuentoDeLinea = (line: { cantidadOrdenada?: number; costoUnitario?: number; descuento?: number; descuentoPorcentaje?: number }): number => {
  const bruto = (Number(line.cantidadOrdenada) || 0) * (Number(line.costoUnitario) || 0);
  return descuentoMontoLinea(bruto, line);
};

/** Totales de una orden. */
export const resumenOrden = (items: LineaOrden[]) => items.reduce(
  (acc, item) => {
    const linea = desgloseLinea(item);
    acc.subtotal += linea.subtotalBruto;
    acc.descuento += linea.descuento;
    acc.base += linea.baseImpuesto;
    acc.iva += linea.impuesto;
    acc.total += linea.totalLinea;
    return acc;
  },
  { subtotal: 0, descuento: 0, base: 0, iva: 0, total: 0 },
);

const buscarEnOrden = (sku: string, ordenItems: LineaOrden[] | undefined) =>
  (ordenItems || []).find((row) => String(row.sku || '').toUpperCase() === String(sku || '').toUpperCase());

/** Subtotal de un ítem recibido. */
export const subtotalRecepcionItem = (it: ItemRecepcion, ordenItems: LineaOrden[] | undefined): number => {
  if (it.subtotal != null && it.subtotal > 0) {
    return subtotalLineaComprobanteEntrada(it.cantidadRecibida, it.costoUnitario, it.subtotal);
  }
  const ordenItem = buscarEnOrden(it.sku, ordenItems);
  if (ordenItem) return subtotalLineaRecepcion(ordenItem, it.cantidadRecibida);
  return subtotalLineaComprobanteEntrada(it.cantidadRecibida, it.costoUnitario);
};

/** Desglose de un ítem recibido, en proporción a lo ordenado. */
export const desgloseRecepcionItem = (it: ItemRecepcion, ordenItems: LineaOrden[] | undefined) => {
  const ordenItem = buscarEnOrden(it.sku, ordenItems);
  const total = subtotalRecepcionItem(it, ordenItems);
  if (!ordenItem || Number(ordenItem.cantidadOrdenada || 0) <= 0) {
    return { subtotalBruto: total, descuento: 0, baseGravable: total, iva: 0, total };
  }
  const proporcion = Number(it.cantidadRecibida || 0) / Number(ordenItem.cantidadOrdenada);
  const brutoOrden = Number(ordenItem.cantidadOrdenada) * Number(ordenItem.costoUnitario || 0);
  const descuentoOrden = Number(ordenItem.descuento || 0)
    || brutoOrden * (Number(ordenItem.descuentoPorcentaje || 0) / 100);
  const baseOrden = ordenItem.baseImpuestoAlGuardar != null
    ? Number(ordenItem.baseImpuestoAlGuardar)
    : Math.max(0, brutoOrden - descuentoOrden);
  const ivaOrden = ordenItem.impuestos != null
    ? Number(ordenItem.impuestos)
    : baseOrden * (Number(ordenItem.tarifaReglaAlGuardar ?? ordenItem.impuestoPorcentaje ?? 0) / 100);
  return {
    subtotalBruto: brutoOrden * proporcion,
    descuento: descuentoOrden * proporcion,
    baseGravable: baseOrden * proporcion,
    iva: ivaOrden * proporcion,
    total,
  };
};

/** Total de un comprobante de entrada. */
export const totalRecepcion = (items: ItemRecepcion[], ordenItems: LineaOrden[] | undefined): number =>
  items.reduce((acc, it) => acc + subtotalRecepcionItem(it, ordenItems), 0);

/** Resumen de un comprobante de entrada. */
export const resumenRecepcion = (items: ItemRecepcion[], ordenItems: LineaOrden[] | undefined) => items.reduce((acc, item) => {
  const linea = desgloseRecepcionItem(item, ordenItems);
  acc.subtotalBruto += linea.subtotalBruto;
  acc.descuento += linea.descuento;
  acc.baseGravable += linea.baseGravable;
  acc.iva += linea.iva;
  acc.total += linea.total;
  return acc;
}, { subtotalBruto: 0, descuento: 0, baseGravable: 0, iva: 0, total: 0 });
