// Cálculos de la tabla de stock: proveedores presentes, filtro, paginación en cliente y valores. Sin React ni HTTP.
import type { StockActualItem } from '@/app/services/inventarioService';

/** Valor del selector para no filtrar. Radix Select no admite `value=""`. */
export const TODOS_PROVEEDORES = '__TODOS__';
/** Agrupa las unidades sin cadena a una orden de compra. Espeja `SIN_PROVEEDOR` del backend. */
export const SIN_PROVEEDOR = 'SIN_PROVEEDOR';

export const STOCK_PAGE_SIZE = 25;

/** Proveedores distintos presentes en el stock, ordenados por nombre. */
export const proveedoresDelStock = (stockActual: StockActualItem[]): Array<{ proveedorId: string; proveedorNombre: string }> => {
  const mapa = new Map<string, string>();
  for (const item of stockActual) {
    const id = item.proveedorId || SIN_PROVEEDOR;
    if (!mapa.has(id)) mapa.set(id, item.proveedorNombre || 'Sin proveedor');
  }
  return [...mapa.entries()]
    .map(([proveedorId, proveedorNombre]) => ({ proveedorId, proveedorNombre }))
    .sort((a, b) => a.proveedorNombre.localeCompare(b.proveedorNombre, 'es'));
};

/** Subconjunto del proveedor elegido (o todo). */
export const filtrarStockPorProveedor = (stockActual: StockActualItem[], filtro: string): StockActualItem[] => (
  filtro === TODOS_PROVEEDORES
    ? stockActual
    : stockActual.filter((item) => (item.proveedorId || SIN_PROVEEDOR) === filtro)
);

const valorCalculado = (item: StockActualItem): number =>
  Number(item.valorTotal ?? Number(item.cantidadDisponible || 0) * Number(item.costoPromedioUnitario || 0));

/** Valor inicial de la fila; si el servidor no lo envía, se usa el total o cantidad por costo. */
export const valorInicialStock = (item: StockActualItem): number =>
  item.valorInicial != null ? Number(item.valorInicial) : valorCalculado(item);

/** Valor actual de la fila con el mismo respaldo que el inicial. */
export const valorActualStock = (item: StockActualItem): number =>
  item.valorActual != null ? Number(item.valorActual) : valorCalculado(item);
