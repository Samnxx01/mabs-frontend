// Búsqueda de SKU por código o nombre para el selector de stock.
import type { BackendProducto } from '@/app/services/productosService';

/** Normaliza un texto de búsqueda. */
const normalizar = (valor: unknown): string => String(valor || '').trim().toUpperCase();

/** Productos cuyo SKU o nombre contienen la consulta (todos si está vacía). */
export const coincidenciasSku = (productos: BackendProducto[], consulta: string): BackendProducto[] => {
  const q = normalizar(consulta);
  return q
    ? productos.filter((producto) => normalizar(producto.sku).includes(q) || normalizar(producto.nombre).includes(q))
    : productos;
};

/** Producto que se confirma al salir del campo: el exacto o, si no hay, la primera coincidencia. */
export const mejorCoincidenciaSku = (productos: BackendProducto[], consulta: string): BackendProducto | undefined => {
  const q = normalizar(consulta);
  if (!q) return undefined;
  const coincidencias = coincidenciasSku(productos, q);
  return coincidencias.find((producto) => normalizar(producto.sku) === q || normalizar(producto.nombre) === q) || coincidencias[0];
};

/**
 * Recorta las opciones pintadas a `maximo`. El SKU seleccionado siempre se incluye: si el recorte
 * lo dejara fuera, Radix pintaría el disparador vacío.
 */
export const opcionesSkuVisibles = (
  productos: BackendProducto[],
  consulta: string,
  seleccionado: string,
  maximo: number,
): { opciones: BackendProducto[]; totalCoincidencias: number } => {
  const coincidencias = coincidenciasSku(productos, consulta);
  const visibles = coincidencias.slice(0, maximo);
  const elegido = String(seleccionado || '').trim();
  if (elegido && !visibles.some((producto) => producto.sku === elegido)) {
    const actual = productos.find((producto) => producto.sku === elegido);
    if (actual) visibles.unshift(actual);
  }
  return { opciones: visibles, totalCoincidencias: coincidencias.length };
};
