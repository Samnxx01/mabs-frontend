/** @module Datos y transformaciones del dominio de productos; sin React ni notificaciones. */
import { type MonedaCopOption, type StockActualItem } from "@/app/services/inventarioService";
import { type AdminProductoPayload, type BackendProducto, type BackendTipoProducto, getProductoVentaRelacionId } from "@/app/services/productosService";
import type { ImagenCardConfig } from "@/app/utils/imagenCard";
/** Identificador estable de media, con respaldo para registros legacy. */
export const mediaRowId = (item: { iud?: string; _id?: string; url?: string }): string =>
    String(item.iud || item._id || item.url || '');
export interface ProductRow {
    id: string;
    sku: string;
    nombre: string;
    categoriaId: string;
    categoria: string;
    subcategoriaId: string;
    subcategoria: string;
    tipo: string;
    moneda: string;
    monedaId: string;
    precio: number | string;
    unidadMedida: string;
    stockMinimo: number;
    cantidadColoresRender: number;
    coloresPermitidos: Array<{
        nombre: string;
        valor: string;
    }>;
    reglasContables: Array<{
        codigo: string;
        aplica?: boolean;
        reglaContableId?: string | null;
    }>;
    reglasVentas: Array<{
        codigo: string;
        aplica?: boolean;
        reglaVentaId?: string | null;
        valor?: number;
    }>;
    productoVentaRelacionId: string;
    /** Override del tamaño de imagen en la tarjeta (null/undefined = tamaño global). */
    imagenCard?: ImagenCardConfig | null;
    productoOrigenId: string;
    manejaVentas: boolean;
    descripcion: string;
    descripcionCorta: string;
    imagen: string;
    media: NonNullable<BackendProducto['productoVentaRelacion']>['media'];
    publicado: boolean;
    destacado: boolean;
    afectaInventario: boolean;
    estadoCatalogo: string;
}
export const PLACEHOLDER = 'https://placehold.co/80x80/f3f4f6/a3a3a3?text=IMG';
export const isDataImage = (value: string): boolean => /^data:image\//i.test(String(value || ''));
export const isBlobUrl = (value: string): boolean => /^blob:/i.test(String(value || ''));
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
export const mediaSrc = (url: string): string => {
    const value = String(url || '').trim();
    if (!value || value === PLACEHOLDER || value.startsWith('http') || value.startsWith('blob:') || value.startsWith('data:'))
        return value;
    if (!value.startsWith('/api') || !API_BASE_URL.startsWith('http'))
        return value;
    return `${API_BASE_URL.replace(/\/api\/?$/, '')}${value}`;
};
export const backendId = (row: {
    _id?: string;
    iud?: string;
    id?: string;
} | null | undefined): string => String(row?.iud || row?._id || row?.id || '');
export const tiposPersistidosUnicos = (tipos: BackendTipoProducto[]): BackendTipoProducto[] => {
    const vistos = new Set<string>();
    return tipos
        .filter((tipo) => backendId(tipo) && !tipo.base)
        .filter((tipo) => {
        const key = String(tipo.nombre || '').trim().toUpperCase();
        if (!key || vistos.has(key))
            return false;
        vistos.add(key);
        return true;
    });
};
export const resolverCodigoTipoProducto = (valor: string, tipos: BackendTipoProducto[]): string => {
    const valorNorm = String(valor || '').trim().toUpperCase();
    if (!valorNorm)
        return '';
    const tipo = tipos.find((item) => (String(item.codigo || '').trim().toUpperCase() === valorNorm
        || String(item.nombre || '').trim().toUpperCase() === valorNorm));
    return String(tipo?.codigo || tipo?.nombre || valorNorm).trim().toUpperCase();
};
export const categoriaId = (categoria: BackendProducto['categoria']): string => typeof categoria === 'object' && categoria !== null ? backendId(categoria) : typeof categoria === 'string' ? categoria : '';
export const categoriaLabel = (categoria: BackendProducto['categoria']): string => typeof categoria === 'object' && categoria !== null ? String(categoria.nombre || '') : typeof categoria === 'string' ? categoria : 'Sin categoría';
export const productoRelacionId = (relacion: BackendProducto['productoVentaRelacion']): string => {
    const origen = relacion?.productoOrigenId;
    return typeof origen === 'object' && origen !== null ? backendId(origen) : String(origen || '');
};
export const productoOrigenRelacion = (producto: BackendProducto): BackendProducto | null => {
    const origen = producto.productoVentaRelacion?.productoOrigen;
    if (typeof origen === 'object' && origen !== null)
        return origen;
    const origenId = producto.productoVentaRelacion?.productoOrigenId;
    if (typeof origenId === 'object' && origenId !== null)
        return origenId;
    return null;
};
export const imagenPrincipal = (producto: BackendProducto, fallback?: BackendProducto | null): string => {
    const mediaImagen = producto.productoVentaRelacion?.media?.find((item) => item.tipo === 'image')?.url;
    if (mediaImagen)
        return mediaSrc(mediaImagen);
    if (Array.isArray(producto.imagenes) && producto.imagenes[0])
        return producto.imagenes[0];
    if (fallback && Array.isArray(fallback.imagenes) && fallback.imagenes[0])
        return fallback.imagenes[0];
    return PLACEHOLDER;
};
export const monedaCopId = (moneda: MonedaCopOption): string => String(moneda._id || moneda.iud || '').trim();
export const resolverMonedaIdProducto = (producto: BackendProducto): string => {
    const raw = producto.productoVentaRelacion?.monedaId ?? null;
    if (!raw)
        return '';
    if (typeof raw === 'object') {
        const obj = raw as {
            _id?: string;
            iud?: string;
        };
        return String(obj._id || obj.iud || '').trim();
    }
    return String(raw).trim();
};
/** Adapta relaciones pobladas y referencias legacy a una fila comercial; conserva precios sin cambiar su unidad. */
export const mapProduct = (producto: BackendProducto): ProductRow => {
    const origen = productoOrigenRelacion(producto);
    return {
        id: backendId(producto),
        sku: String(origen?.sku || producto.sku || ''),
        nombre: String(producto.nombre || origen?.nombre || ''),
        categoriaId: categoriaId(producto.categoria || origen?.categoria),
        categoria: categoriaLabel(producto.categoria || origen?.categoria),
        subcategoriaId: categoriaId(producto.subcategoria || origen?.subcategoria),
        subcategoria: categoriaLabel(producto.subcategoria || origen?.subcategoria),
        tipo: String(producto.tipo || origen?.tipo || 'PRODUCTO'),
        moneda: String(producto.moneda || origen?.moneda || 'COP'),
        monedaId: resolverMonedaIdProducto(producto),
        precio: Number(producto.productoVentaRelacion?.precio ?? producto.precio ?? origen?.precio ?? 0),
        unidadMedida: String(producto.unidadMedida || origen?.unidadMedida || 'UNIDAD'),
        stockMinimo: Number(producto.stockMinimo || origen?.stockMinimo || 0),
        cantidadColoresRender: Number(producto.productoVentaRelacion?.cantidadColoresRender || 0),
        coloresPermitidos: (producto.productoVentaRelacion?.coloresPermitidos || []).map((color, index) => ({
            nombre: String(color.nombre || `Color ${index + 1}`),
            valor: String(color.valor || '#000000'),
        })),
        reglasContables: (producto.productoVentaRelacion?.reglasContables || [])
            .filter((regla) => regla?.aplica !== false && regla?.codigo)
            .map((regla) => ({
            codigo: String(regla.codigo || '').toUpperCase(),
            aplica: regla.aplica !== false,
            reglaContableId: regla.reglaContableId || null,
        })),
        reglasVentas: (producto.productoVentaRelacion?.reglasVentas || [])
            .filter((regla) => regla?.aplica !== false && regla?.codigo)
            .map((regla) => ({
            codigo: String(regla.codigo || '').toUpperCase(),
            aplica: regla.aplica !== false,
            reglaVentaId: regla.reglaVentaId || null,
            valor: Number.isFinite(Number(regla.valor)) ? Number(regla.valor) : undefined,
        })),
        productoVentaRelacionId: getProductoVentaRelacionId(producto),
        imagenCard: producto.imagenCard ?? producto.productoVentaRelacion?.imagenCard ?? null,
        productoOrigenId: productoRelacionId(producto.productoVentaRelacion),
        manejaVentas: producto.productoVentaRelacion?.manejaVentas !== false,
        descripcion: String(producto.descripcion || origen?.descripcion || ''),
        descripcionCorta: String(producto.descripcionCorta || origen?.descripcionCorta || ''),
        imagen: imagenPrincipal(producto, origen),
        media: producto.productoVentaRelacion?.media || [],
        publicado: producto.estadoProducto === true && String(producto.estadoCatalogo || '').toUpperCase() === 'ACTIVO',
        destacado: producto.productoVentaRelacion?.destacado === true,
        afectaInventario: producto.productoVentaRelacion?.afectaInventario !== false,
        estadoCatalogo: String(producto.estadoCatalogo || 'INACTIVO'),
    };
};
/** Prepara el contrato HTTP: omite SKU para ventas derivadas y no persiste URLs temporales de previsualización. */
export const toPayload = (product: ProductRow): AdminProductoPayload => ({
    nombre: product.nombre,
    sku: product.productoOrigenId ? undefined : product.sku || undefined,
    descripcion: product.descripcion || '',
    descripcionCorta: product.descripcionCorta || '',
    precio: Number(product.precio),
    moneda: product.moneda || 'COP',
    monedaId: product.monedaId || null,
    tipo: product.tipo,
    unidadMedida: product.unidadMedida || 'UNIDAD',
    stockMinimo: Math.max(0, Number(product.stockMinimo) || 0),
    categoria: product.categoriaId || null,
    subcategoria: product.subcategoriaId || null,
    imagenes: product.imagen && product.imagen !== PLACEHOLDER && !isDataImage(product.imagen) && !isBlobUrl(product.imagen) ? [product.imagen] : [],
    estadoCatalogo: product.publicado ? 'ACTIVO' : 'INACTIVO',
    productoOrigenId: product.productoOrigenId || null,
    manejaVentas: product.manejaVentas,
    destacado: product.destacado,
    afectaInventario: product.afectaInventario,
    cantidadColoresRender: Math.max(0, Math.min(50, Number(product.cantidadColoresRender) || 0)),
    coloresPermitidos: product.coloresPermitidos.slice(0, Math.max(0, Math.min(50, Number(product.cantidadColoresRender) || 0))),
    reglasContables: product.reglasContables
        .filter((regla) => regla.aplica !== false && regla.codigo)
        .map((regla) => ({ codigo: regla.codigo, aplica: true, reglaContableId: regla.reglaContableId || null })),
    reglasVentas: product.reglasVentas
        .filter((regla) => regla.aplica !== false && regla.codigo)
        .map((regla) => {
        const valor = Number(regla.valor);
        return {
            codigo: regla.codigo,
            aplica: true,
            reglaVentaId: regla.reglaVentaId || null,
            valor: Number.isFinite(valor) ? valor : 0,
        };
    }),
});
export const EMPTY_PRODUCT: ProductRow = {
    id: '',
    sku: '',
    nombre: '',
    categoriaId: '',
    categoria: '',
    subcategoriaId: '',
    subcategoria: '',
    tipo: '',
    moneda: 'COP',
    monedaId: '',
    precio: '',
    unidadMedida: 'UNIDAD',
    stockMinimo: 0,
    cantidadColoresRender: 0,
    coloresPermitidos: [],
    reglasContables: [],
    reglasVentas: [],
    productoVentaRelacionId: '',
    productoOrigenId: '',
    manejaVentas: true,
    descripcion: '',
    descripcionCorta: '',
    imagen: PLACEHOLDER,
    media: [],
    publicado: false,
    destacado: false,
    afectaInventario: true,
    estadoCatalogo: 'INACTIVO',
};
/** Suma las cantidades por SKU normalizado entre bodegas sin mutar las filas recibidas. */
export const stockKardexPorSku = (stockActual: StockActualItem[]): Record<string, number> => stockActual.reduce((acc, item) => {
    const sku = String(item.sku || '').trim().toUpperCase();
    if (!sku)
        return acc;
    acc[sku] = (acc[sku] || 0) + Number(item.cantidadDisponible || 0);
    return acc;
}, {} as Record<string, number>);
