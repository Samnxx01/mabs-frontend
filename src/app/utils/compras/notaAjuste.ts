/**
 * Reglas puras de la captura por producto de la nota de ajuste: líneas tomadas de la orden de compra y armado de los ítems
 * que se envían. Sin React ni HTTP. La regla de negocio real vive en el backend; esto solo avisa antes de enviar.
 * EN: Pure rules for the per-product capture of the adjustment note.
 */

/**
 * - `GLOBAL`: se escribe un valor.
 * - `DEVOLUCION`: los ítems salen de la devolución elegida.
 * - `PRECIO`: cantidad y precio nuevo por producto.
 * - `FALTANTE`: cantidad que no llegó (se descuenta completa).
 * - `CANTIDAD`: unidades adicionales aceptadas (sobrante).
 */
export type ModoNotaAjuste = 'GLOBAL' | 'DEVOLUCION' | 'PRECIO' | 'FALTANTE' | 'CANTIDAD';
export type ModoCaptura = Extract<ModoNotaAjuste, 'PRECIO' | 'FALTANTE' | 'CANTIDAD'>;

export interface LineaOrden { sku: string; recibida: number; costoUnitario: number }
export interface EntradaLinea { cantidad?: string; precio?: string }
export interface ItemNotaAjuste { sku: string; cantidad: number; valorUnitarioNuevo?: number }

export function modoPorBanderas(datos: Record<string, unknown> | undefined): ModoNotaAjuste {
  if (!datos || datos.permiteSinItems === true) return 'GLOBAL';
  if (datos.afectaCantidad === true) return datos.requiereDevolucionCompra === true ? 'DEVOLUCION' : 'CANTIDAD';
  return datos.afectaCosto === true ? 'PRECIO' : 'FALTANTE';
}

/** Productos recibidos de la orden, uno por SKU (el servidor toma la primera línea de cada SKU como referencia). */
export function lineasDeOrden(items: Array<{ sku?: string; cantidadRecibida?: number; cantidadOrdenada?: number; costoUnitario?: number }>): LineaOrden[] {
  const porSku = new Map<string, LineaOrden>();
  for (const item of items) {
    const sku = String(item.sku ?? '').trim().toUpperCase();
    if (!sku) continue;
    const recibida = Number(item.cantidadRecibida || item.cantidadOrdenada || 0);
    const previa = porSku.get(sku);
    if (previa) previa.recibida += recibida;
    else porSku.set(sku, { sku, recibida, costoUnitario: Number(item.costoUnitario || 0) });
  }
  return [...porSku.values()];
}

/**
 * Ítems de la nota a partir de lo escrito; las líneas sin cantidad se ignoran.
 * @returns Ítems y mensajes de lo que hay que corregir.
 */
export function armarItemsAjuste(
  lineas: LineaOrden[], entradas: Record<string, EntradaLinea>, modo: ModoCaptura, naturaleza: 'CREDITO' | 'DEBITO',
): { items: ItemNotaAjuste[]; errores: string[] } {
  const items: ItemNotaAjuste[] = [];
  const errores: string[] = [];
  for (const { sku, recibida, costoUnitario } of lineas) {
    const cantidad = Number(entradas[sku]?.cantidad || 0);
    if (!cantidad) continue;
    if (cantidad < 0) { errores.push(`La cantidad de ${sku} debe ser mayor a 0.`); continue; }
    if (modo !== 'CANTIDAD' && cantidad > recibida) { errores.push(`La cantidad de ${sku} supera lo recibido (${recibida}).`); continue; }
    if (modo === 'CANTIDAD') { items.push({ sku, cantidad }); continue; }
    if (modo === 'FALTANTE') { items.push({ sku, cantidad, valorUnitarioNuevo: 0 }); continue; }
    const escrito = String(entradas[sku]?.precio ?? '').trim();
    const nuevo = Number(escrito);
    if (!escrito || !(nuevo >= 0)) errores.push(`Indique el precio nuevo de ${sku}.`);
    else if (naturaleza === 'CREDITO' && nuevo >= costoUnitario) errores.push(`El precio nuevo de ${sku} debe ser menor a ${costoUnitario} en una nota crédito.`);
    else if (naturaleza === 'DEBITO' && nuevo <= costoUnitario) errores.push(`El precio nuevo de ${sku} debe ser mayor a ${costoUnitario} en una nota débito.`);
    else items.push({ sku, cantidad, valorUnitarioNuevo: nuevo });
  }
  if (!items.length && !errores.length) errores.push('Indique la cantidad de al menos un producto.');
  return { items, errores };
}
