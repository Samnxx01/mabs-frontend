/** Cálculos de presentación del carrito, compartidos por la página y el mini carrito. Funciones puras. */

export interface LineaConTotal { totalConImpuestos?: number | string | null; price: number; quantity: number }

/** Total de un grupo de líneas de un mismo producto: manda el total con impuestos del backend si viene. */
export const totalGrupoCarrito = (lines: LineaConTotal[]): number =>
  lines.reduce((sum, line) => sum + Number(line.totalConImpuestos ?? line.price * line.quantity), 0);

export interface ItemConMontos { grossSubtotal?: number | string | null; netSubtotal?: number | string | null }

/** Ítems que tienen descuento, cada uno con su monto. */
export const itemsConDescuento = <T extends ItemConMontos>(items: T[]): Array<{ item: T; descuento: number }> =>
  items
    .filter((item) => Number(item.grossSubtotal || 0) > Number(item.netSubtotal || 0))
    .map((item) => ({ item, descuento: Number(item.grossSubtotal || 0) - Number(item.netSubtotal || 0) }));
