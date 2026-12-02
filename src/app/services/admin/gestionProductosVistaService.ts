/** @module Datos derivados para pintar Gestión de Productos. Funciones puras: sin React, sin red y sin mensajes. */
import { esCategoriaPadre, type BackendCategoria } from '../productosService';
import { etiquetaCampoValorReglaVentaProducto, placeholderValorPorComportamiento, reglaVentaPermiteValorEnProducto, resolverComportamientoDesdeReglaVenta, resumenValorReglaVenta, type ReglaVenta, type TipoReglaVentaCatalogo } from '../reglasVentasService';
import type { ImagenCardConfig } from '../../utils/imagenCard';
import { backendId, type ProductRow } from './gestionProductosDatosService';

const porNombre = (a: BackendCategoria, b: BackendCategoria): number => String(a.nombre || '').localeCompare(String(b.nombre || ''));

/** Categorías padre ordenadas por nombre (filtro del listado). */
export const categoriasPadreOrdenadas = (categorias: BackendCategoria[]): BackendCategoria[] =>
    categorias.filter(esCategoriaPadre).slice().sort(porNombre);

/** Padres activos de nivel 1 ordenados por nombre (diálogo de creación). */
export const padresActivosOrdenados = (categorias: BackendCategoria[]): BackendCategoria[] =>
    categorias.filter((categoria) => (Number(categoria.nivel || 1) === 1 && categoria.estado !== false)).sort(porNombre);

/** Hijas de una categoría según su referencia `padre` (poblada o como id). */
export const hijasDeCategoria = (categorias: BackendCategoria[], categoria: BackendCategoria): BackendCategoria[] =>
    categorias.filter((item) => {
        const padre = typeof item.padre === 'object' && item.padre !== null
            ? backendId(item.padre)
            : String(item.padre || '');
        return padre === backendId(categoria);
    });

const esDeEntidad = (c: BackendCategoria, entidad: string | undefined): boolean => (Number(c.nivel) === 2) === (entidad === 'subcategoria');

/** Totales que muestra el diálogo de tamaño de imagen de categorías. */
export const contarImagenCategorias = (categorias: BackendCategoria[], entidad: string | undefined) => ({
    totalItems: categorias.filter((c) => esDeEntidad(c, entidad)).length,
    itemsPersonalizados: categorias.filter((c) => esDeEntidad(c, entidad) && c.imagenCard).length,
});

/** Refleja en la lista local el tamaño guardado: `todos` borra los propios de la entidad. */
export const aplicarImagenCategoria = (categorias: BackendCategoria[], entidad: string, scope: string, itemId: string, config: unknown): BackendCategoria[] =>
    categorias.map((c) => {
        if (scope === 'todos') return esDeEntidad(c, entidad) ? { ...c, imagenCard: null } : c;
        return backendId(c) === itemId ? { ...c, imagenCard: config as BackendCategoria['imagenCard'] } : c;
    });

/** Totales del diálogo de tamaño de imagen: solo productos con relación de venta. */
export const contarImagenProductos = (productos: ProductRow[]) => ({
    totalProductos: productos.filter((item) => item.productoVentaRelacionId).length,
    productosPersonalizados: productos.filter((item) => item.productoVentaRelacionId && item.imagenCard).length,
});

export const aplicarImagenProducto = (items: ProductRow[], scope: string, relacionId: string, config: ImagenCardConfig | null): ProductRow[] =>
    items.map((item) => (
        scope === 'todos'
            ? { ...item, imagenCard: null }
            : item.productoVentaRelacionId === relacionId ? { ...item, imagenCard: config } : item
    ));

/** Datos de una regla de venta dentro del formulario, con la vista previa del descuento. */
export function vistaReglaVenta(regla: ReglaVenta, current: ProductRow, tiposReglaVenta: TipoReglaVentaCatalogo[]) {
    const codigo = String(regla.codigo || '').toUpperCase();
    const asignada = current.reglasVentas.find((item) => item.codigo === codigo && item.aplica !== false);
    const checked = Boolean(asignada);
    const comportamiento = resolverComportamientoDesdeReglaVenta(regla, tiposReglaVenta);
    const permiteValor = reglaVentaPermiteValorEnProducto(comportamiento);
    const valorMostrar = Number.isFinite(Number(asignada?.valor)) ? Number(asignada?.valor) : NaN;
    const reglaResumen = { ...regla, valor: valorMostrar };
    const precioComercial = Number(current.precio || 0);
    const porcentajeEquivalente = comportamiento === 'DESCUENTO_FIJO'
        && Number.isFinite(valorMostrar)
        && precioComercial > 0
        ? Math.min(100, Math.max(0, (valorMostrar / precioComercial) * 100))
        : null;
    const montoDescuento = comportamiento === 'DESCUENTO_PORCENTAJE' && Number.isFinite(valorMostrar) && precioComercial > 0
        ? Math.round((precioComercial * Math.min(100, Math.max(0, valorMostrar))) / 100)
        : comportamiento === 'DESCUENTO_FIJO' && Number.isFinite(valorMostrar)
            ? Math.min(Math.max(0, valorMostrar), precioComercial)
            : null;
    const detalleDescuento = montoDescuento !== null && precioComercial > 0
        ? ` · Descuento: $${montoDescuento.toLocaleString('es-CO')} → precio final $${Math.max(0, precioComercial - montoDescuento).toLocaleString('es-CO')}`
        : '';
    return {
        codigo,
        checked,
        permiteValor,
        etiqueta: () => etiquetaCampoValorReglaVentaProducto(comportamiento),
        min: comportamiento === 'LIMITE_CANTIDAD' ? 1 : 0,
        max: comportamiento === 'DESCUENTO_PORCENTAJE'
            ? 100
            : comportamiento === 'DESCUENTO_FIJO'
                ? Math.max(0, Number(current.precio || 0))
                : undefined,
        step: comportamiento === 'LIMITE_CANTIDAD' ? 1 : comportamiento === 'DESCUENTO_PORCENTAJE' ? 0.01 : 1,
        valorTexto: Number.isFinite(Number(asignada?.valor)) ? String(asignada?.valor) : '',
        placeholder: () => placeholderValorPorComportamiento(comportamiento),
        resumen: () => (Number.isFinite(valorMostrar)
            ? `En carrito: ${resumenValorReglaVenta(reglaResumen, tiposReglaVenta)}${porcentajeEquivalente !== null ? ` (${porcentajeEquivalente.toLocaleString('es-CO', { maximumFractionDigits: 2 })}% del precio)` : ''}${detalleDescuento}`
            : 'Indique el valor para aplicar esta regla en el carrito'),
    };
}
