import type { PipelineBProductoConfigurado } from '@/app/services/pipelineBComisionService';

/** Una fila por regla de venta de los productos cuyo SKU contiene el filtro (ya normalizado en minúsculas). */
export const reglasDeVentaPorSku = (filas: PipelineBProductoConfigurado[], filtro: string) =>
    filas.filter((producto) => !filtro || String(producto.sku || '').toLowerCase().includes(filtro))
        .flatMap((producto) => producto.reglasVentas.map((regla, index) => ({ producto, regla, index })));
