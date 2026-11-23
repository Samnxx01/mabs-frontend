/** Calculos de stock, valoracion y ordenes. Sin HTTP, React ni mutaciones de las entradas. */
import type { AjusteInventario, InventarioOrdenCompra, InventarioSaldo, StockActualItem } from '../inventarioService';
import { totalLineaOrdenCompra } from './ordenCompraLineaCalculo';
/** Conserva el calculo y redondeo usados en el listado y las operaciones. */
export const resolverStockKardexSku = (sku: string, filas: StockActualItem[] = []): number => {
    const skuNorm = String(sku || '').trim().toUpperCase();
    if (!skuNorm)
        return 0;
    return filas
        .filter((item) => String(item.sku || '').trim().toUpperCase() === skuNorm)
        .reduce((acc, item) => acc + Number(item.cantidadDisponible || 0), 0);
};
/** Conserva el calculo y redondeo usados en el listado y las operaciones. */
export const sumSubtotalOrdenCompra = (oc: InventarioOrdenCompra): number => (oc.items || []).reduce((acc, it) => acc + totalLineaOrdenCompra(it), 0);
/** Conserva el calculo y redondeo usados en el listado y las operaciones. */
export const calcularCostoUnitarioOrdenCompra = (item: InventarioOrdenCompra['items'][number]): number => {
    const cantidadOrdenada = Number(item.cantidadOrdenada || 0);
    const lineTotal = totalLineaOrdenCompra(item);
    if (cantidadOrdenada > 0 && lineTotal > 0) {
        return Math.round(((lineTotal / cantidadOrdenada) + Number.EPSILON) * 100) / 100;
    }
    return Math.round((Number(item.costoUnitario || 0) + Number.EPSILON) * 100) / 100;
};
/** Conserva el calculo y redondeo usados en el listado y las operaciones. */
export const buildResumenStockConsulta = (filas: StockActualItem[], stockFiltro: {
    sku: string;
}, bodegaVistaStock: string): InventarioSaldo | null => {
    if (!filas.length)
        return null;
    const unidades = filas.reduce((acc, item) => acc + Number(item.cantidadDisponible || 0), 0);
    const valor = filas.reduce((acc, item) => acc + Number(item.valorTotal ?? Number(item.cantidadDisponible || 0) * Number(item.costoPromedioUnitario || 0)), 0);
    return {
        sku: stockFiltro.sku.trim() || filas[0]?.sku || '',
        bodega: bodegaVistaStock.trim() || 'TODAS',
        cantidadDisponible: unidades,
        costoPromedioUnitario: unidades > 0 ? valor / unidades : 0,
    };
};
/** Agrega valor con/sin IVA, unidades, SKU distintos y ajustes solicitados. */
export function resumenInventario(stockActual: StockActualItem[], ajustes: AjusteInventario[]) {
    const valoresInventario = stockActual.reduce((acc, item) => {
        const valorKardex = Number(item.valorTotal
            ?? Number(item.cantidadDisponible || 0) * Number(item.costoPromedioUnitario || 0));
        const valorConIva = Number(item.valorConIva ?? valorKardex);
        const valorSinIva = Number(item.valorSinIva ?? valorConIva);
        return {
            conIva: acc.conIva + valorConIva,
            sinIva: acc.sinIva + valorSinIva,
        };
    }, { conIva: 0, sinIva: 0 });
    const unidades = stockActual.reduce((acc, item) => acc + Number(item.cantidadDisponible || 0), 0);
    const pendientes = ajustes.filter((ajuste) => ajuste.estado === 'SOLICITADO').length;
    return {
        skus: new Set(stockActual.map((item) => item.sku)).size,
        unidades,
        valorConIva: valoresInventario.conIva,
        valorSinIva: valoresInventario.sinIva,
        pendientes,
    };
}
