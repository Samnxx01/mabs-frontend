import type { AdminProductoPayload } from '../productosService';
/** Reglas y validaciones de edicion de productos. Funciones puras; no muestran mensajes ni escriben en React. */
import type { InventarioUnidadMedida } from '../inventarioService';
import type { ReglaContable } from '../reglasContablesService';
import { normalizarValorReglaVentaProducto, reglaVentaPermiteValorEnProducto, resolverComportamientoDesdeReglaVenta, type ReglaVenta, type TipoReglaVentaCatalogo } from '../reglasVentasService';
import { toPayload, type ProductRow } from './gestionProductosDatosService';
/** Normaliza reglas asignadas y exige valores finitos antes de construir el payload. */
export const buildProductoPayload = (form: ProductRow, reglasVentas: ReglaVenta[], tiposReglaVenta: TipoReglaVentaCatalogo[]): AdminProductoPayload => {
    const reglasVentasNormalizadas = form.reglasVentas
        .filter((regla) => regla.aplica !== false && regla.codigo)
        .map((asignada) => {
        const catalogo = reglasVentas.find((regla) => String(regla.codigo || '').toUpperCase() === asignada.codigo);
        const comportamiento = catalogo
            ? resolverComportamientoDesdeReglaVenta(catalogo, tiposReglaVenta)
            : null;
        const valor = Number(asignada.valor);
        if (!Number.isFinite(valor)) {
            throw new Error(`Falta valor para la regla ${asignada.codigo}`);
        }
        let valorNorm = valor;
        if (reglaVentaPermiteValorEnProducto(comportamiento)) {
            const validado = normalizarValorReglaVentaProducto(comportamiento, valorNorm);
            if (validado !== null)
                valorNorm = validado;
        }
        return {
            codigo: asignada.codigo,
            aplica: true,
            reglaVentaId: asignada.reglaVentaId || catalogo?.iud || catalogo?._id || null,
            valor: valorNorm,
        };
    });
    return toPayload({ ...form, reglasVentas: reglasVentasNormalizadas });
};
/** Valida el valor de las reglas y evita descuentos fijos superiores al precio. */
export const validarReglasVentasProducto = (form: ProductRow, reglasVentas: ReglaVenta[], tiposReglaVenta: TipoReglaVentaCatalogo[]): string | null => {
    for (const asignada of form.reglasVentas.filter((regla) => regla.aplica !== false && regla.codigo)) {
        const catalogo = reglasVentas.find((regla) => String(regla.codigo || '').toUpperCase() === asignada.codigo);
        if (!catalogo)
            continue;
        const comportamiento = resolverComportamientoDesdeReglaVenta(catalogo, tiposReglaVenta);
        if (!reglaVentaPermiteValorEnProducto(comportamiento))
            continue;
        const valorBase = Number(asignada.valor);
        if (!Number.isFinite(valorBase)) {
            return `Parametrice el valor de la regla "${catalogo.nombre || asignada.codigo}" en este producto.`;
        }
        const valorNorm = normalizarValorReglaVentaProducto(comportamiento, valorBase);
        if (valorNorm === null) {
            return `Indique un valor valido para la regla "${catalogo.nombre || asignada.codigo}".`;
        }
        const precioComercial = Number(form.precio || 0);
        if (comportamiento === 'DESCUENTO_FIJO' && valorNorm > precioComercial) {
            return `El descuento de la regla "${catalogo.nombre || asignada.codigo}" no puede superar el precio comercial ($${precioComercial.toLocaleString('es-CO')}).`;
        }
    }
    return null;
};
/** Comprueba el alcance de categoria de una regla. */
export const reglaAplicaCategoria = (regla: ReglaContable | ReglaVenta, categoriaId: string): boolean => {
    const categorias = (regla.categoriasAplicacion || []).map((categoria) => String(categoria));
    return categorias.length === 0 || (!!categoriaId && categorias.includes(categoriaId));
};
/** Resuelve reglas contables masivas aplicables a la categoria. */
export const reglasMasivasProducto = (reglasContables: ReglaContable[], categoriaId = ''): ProductRow['reglasContables'] => reglasContables
    .filter((regla) => regla.aplicaEnCarrito === true && regla.estado !== false && reglaAplicaCategoria(regla, categoriaId))
    .map((regla) => ({ codigo: String(regla.codigo || '').toUpperCase(), aplica: true }));
/** Limita colores a 50 y conserva las posiciones existentes. */
export const syncColoresPermitidos = (cantidad: number, coloresActuales: ProductRow['coloresPermitidos'] = []): ProductRow['coloresPermitidos'] => {
    const total = Math.max(0, Math.min(50, Number(cantidad) || 0));
    return Array.from({ length: total }, (_, index) => coloresActuales[index] || {
        nombre: `Color ${index + 1}`,
        valor: '#000000',
    });
};
/** Resuelve el detalle de unidad y su conversion base. */
export const detalleUnidadMedida = (unidadesMedida: InventarioUnidadMedida[], codigo: string): string => {
    const unidad = unidadesMedida.find((item) => item.codigo === codigo || item.nombre === codigo);
    if (!unidad)
        return 'Sin detalle de unidad parametrizado';
    const tipo = String(unidad.tipoUnidad || '');
    const conversion = unidad.unidadBaseRelacionada
        ? ` | Base: ${unidad.unidadBaseRelacionada.codigo} x ${unidad.factorConversionHaciaBase || 1}`
        : '';
    return `${tipo || 'Sin tipo de unidad'}${conversion}`;
};
/** Valida el formulario y su stock antes de persistir; devuelve el primer error o null. */
export function validarGuardadoProducto(form: ProductRow, stockDisponible: number, limitesCatalogo: {
    nombreMax: number;
    descripcionMax: number;
}, precioMinimoCatalogo: number, reglasVentas: ReglaVenta[], tiposReglaVenta: TipoReglaVentaCatalogo[]): string | null {
    if (!form.productoOrigenId) {
        return 'Selecciona un producto con stock disponible en Kardex.';
    }
    if (stockDisponible <= 0) {
        return 'El producto seleccionado no tiene stock disponible en inventario.';
    }
    const precioFormulario = Number(form.precio);
    if (!form.nombre.trim() || String(form.precio).trim() === '' || !Number.isFinite(precioFormulario) || precioFormulario <= 0) {
        return 'Nombre y precio son obligatorios.';
    }
    if (form.nombre.length > limitesCatalogo.nombreMax) {
        return `El nombre supera ${limitesCatalogo.nombreMax} caracteres.`;
    }
    if ((form.descripcion || '').length > limitesCatalogo.descripcionMax) {
        return `La descripcion supera ${limitesCatalogo.descripcionMax} caracteres.`;
    }
    if (precioMinimoCatalogo > 0 && precioFormulario < precioMinimoCatalogo) {
        return `El precio no puede ser inferior al precio del producto en catálogo (${precioMinimoCatalogo.toLocaleString('es-CO')} ${form.moneda || 'COP'}).`;
    }
    if (!form.tipo.trim()) {
        return 'Selecciona o crea un tipo de producto.';
    }
    const errorReglasVenta = validarReglasVentasProducto(form, reglasVentas, tiposReglaVenta);
    if (errorReglasVenta) {
        return errorReglasVenta;
    }
    return null;
}
