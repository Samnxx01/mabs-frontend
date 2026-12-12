/**
 * Utilidades puras de productos: ids y jerarquía de categorías, URL de media y mapeo backend -> tarjeta de producto.
 */

import type { BackendCategoria, BackendProducto } from './productosTipos';
import type { Product as ComponentProduct } from '../../../types/components';

// ── Mapeo backend → ComponentProduct (para ProductCard) ───────────────────

const PLACEHOLDER = 'https://placehold.co/400x320/f3f4f6/a3a3a3?text=Producto';

export function getCategoriaId(cat: BackendCategoria, index = 0): string {
  return String(cat.iud || cat._id || cat.id || `cat-${index}`);
}

export function getCategoriaPadreId(cat: BackendCategoria): string | null {
  const padre = cat.padre;
  if (!padre) return null;
  if (typeof padre === 'string') return padre;
  return String(padre.iud || padre._id || padre.id || '').trim() || null;
}

export function esCategoriaPadre(cat: BackendCategoria): boolean {
  return cat.tipoCategoria === 'PADRE' || Number(cat.nivel) === 1;
}

export function esSubcategoriaDe(cat: BackendCategoria, categoriaPadreId: string): boolean {
  return (cat.tipoCategoria === 'SUBCATEGORIA' || Number(cat.nivel) === 2)
    && getCategoriaPadreId(cat) === String(categoriaPadreId || '');
}

/** Resuelve query ?categoria= (id o nombre legado) al ObjectId de categoría. */
export function resolverCategoriaDesdeQuery(
  param: string | null | undefined,
  categorias: BackendCategoria[]
): string | undefined {
  const raw = String(param || '').trim();
  if (!raw) return undefined;

  const byId = categorias.find((c) => getCategoriaId(c) === raw);
  if (byId) return getCategoriaId(byId);

  const norm = raw.toLowerCase();
  const byName = categorias.find(
    (c) => String(c.nombre || '').toLowerCase() === norm
      || String(c.nombre || '').toLowerCase().replace(/\s+/g, '-') === norm
  );
  return byName ? getCategoriaId(byName) : raw;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export const mediaSrc = (url: string): string => {
  const value = String(url || '').trim();
  if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('blob:')) return value;
  if (!value.startsWith('/api') || !API_BASE_URL.startsWith('http')) return value;
  return `${API_BASE_URL.replace(/\/api\/?$/, '')}${value}`;
};

export const mapCategoriaConMediaUrl = (cat: BackendCategoria): BackendCategoria => {
  if (!cat.media?.url) return cat;
  return {
    ...cat,
    media: {
      ...cat.media,
      url: mediaSrc(cat.media.url),
    },
  };
};

export function getProductoVentaRelacionId(producto: BackendProducto | null | undefined): string {
  const resolveId = (value: unknown): string => {
    if (value == null) return '';
    if (typeof value === 'string') return value.trim();
    if (typeof value === 'object') {
      const row = value as { iud?: unknown; _id?: unknown; id?: unknown };
      return resolveId(row.iud ?? row._id ?? row.id);
    }
    return '';
  };

  const direct = resolveId(producto?.productoVentaRelacionId);
  if (direct) return direct;

  // La relación puede llegar poblada (objeto) o como id suelto; `resolveId` cubre ambas formas.
  return resolveId(producto?.productoVentaRelacion);
}

export function getProductoDescripcionCompleta(p: BackendProducto): string {
  const relacion = p.productoVentaRelacion;
  return String(
    p.descripcion
    || relacion?.descripcion
    || p.descripcionCorta
    || relacion?.descripcionCorta
    || '',
  ).trim();
}

export function mapProducto(p: BackendProducto): ComponentProduct {
  const relacion = p.productoVentaRelacion;
  const subcategoriaRelacion = relacion?.subcategoria ?? p.subcategoria;
  const nombreSubcategoria = typeof subcategoriaRelacion === 'object' && subcategoriaRelacion !== null
    ? subcategoriaRelacion.nombre
    : '';
  // Si la relación de venta no tiene descripción, se usa la del producto de origen (cuando viene poblado).
  const origen = relacion?.productoOrigen;
  const descripcionOrigen = typeof origen === 'object' && origen !== null
    ? String(origen.descripcionCorta || origen.descripcion || '').trim()
    : '';
  const imagenesRelacion = Array.isArray(relacion?.imagenes) ? relacion.imagenes : [];
  const imagenesProducto = Array.isArray(p.imagenes) ? p.imagenes : [];
  const precioOriginal = Number(relacion?.precio ?? p.precio ?? 0);
  const precioDetalle = p.precioDetalle ?? relacion?.precioDetalle;
  const precioFinalBackend = p.precioFinal ?? relacion?.precioFinal;
  const precioOriginalFinalBackend = p.precioOriginalFinal ?? relacion?.precioOriginalFinal;
  const tienePrecioFinalBackend = precioFinalBackend !== undefined
    && precioFinalBackend !== null
    && Number.isFinite(Number(precioFinalBackend));
  const reglaDescuento = (relacion?.reglasVentas || []).find((regla) => {
    const comportamiento = String(regla.comportamiento || '').toUpperCase();
    const codigo = String(regla.codigo || '').toUpperCase();
    return regla.aplica !== false && (
      comportamiento === 'DESCUENTO_PORCENTAJE' ||
      comportamiento === 'DESCUENTO_FIJO' ||
      (!comportamiento && codigo.startsWith('DESCUENTO'))
    );
  });
  const valorDescuento = Math.max(0, Number(reglaDescuento?.valor || 0));
  const esPorcentaje = String(reglaDescuento?.comportamiento || '').toUpperCase() === 'DESCUENTO_PORCENTAJE';
  const descuentoMontoLegacy = reglaDescuento
    ? Math.min(precioOriginal, esPorcentaje ? precioOriginal * valorDescuento / 100 : valorDescuento)
    : 0;
  const descuentoMonto = tienePrecioFinalBackend
    ? Math.max(0, Number(precioDetalle?.descuentoMonto || 0))
    : descuentoMontoLegacy;
  const porcentajeDescuento = tienePrecioFinalBackend
    ? Math.max(0, Number(precioDetalle?.porcentajeDescuento || 0))
    : precioOriginal > 0 && descuentoMonto > 0
      ? Math.round((descuentoMonto / precioOriginal) * 10000) / 100
      : 0;
  const precioMostrar = tienePrecioFinalBackend
    ? Math.max(0, Number(precioFinalBackend))
    : Math.max(0, precioOriginal - descuentoMonto);
  const precioOriginalMostrar = tienePrecioFinalBackend
    ? Math.max(0, Number(precioOriginalFinalBackend ?? precioDetalle?.precioOriginalFinal ?? precioOriginal))
    : precioOriginal;

  return {
    id: String(p.iud || p._id || p.id || ''),
    name: relacion?.nombre || p.nombre,
    description: relacion?.descripcionCorta || relacion?.descripcion || p.descripcionCorta || p.descripcion
      || descripcionOrigen || '',
    price: precioMostrar,
    originalPrice: descuentoMonto > 0 ? precioOriginalMostrar : undefined,
    discount: porcentajeDescuento > 0 ? porcentajeDescuento : undefined,
    image: imagenesRelacion[0] ? mediaSrc(imagenesRelacion[0]) : imagenesProducto[0] ? mediaSrc(imagenesProducto[0]) : PLACEHOLDER,
    category: nombreSubcategoria,
    imagenCard: p.imagenCard ?? relacion?.imagenCard ?? null,
  };
}
