import { useState } from 'react';
import type { PipelineBComisionLineaProducto, PipelineBProductoConfigurado } from '@/app/services/pipelineBComisionService';
import { reglasDeVentaPorSku } from '@/app/services/pipelineBComisionTablas';
import { paginarFilas } from '@/app/services/listas/paginarFilas';

/** Filtro por SKU y paginación local de las reglas de venta configuradas. */
export function useProductosConfigurados(filas: PipelineBProductoConfigurado[]) {
    const [sku, setSku] = useState('');
    const [pagina, setPagina] = useState(1);
    const filtro = sku.trim().toLowerCase();
    const registros = reglasDeVentaPorSku(filas, filtro);
    const { totalPaginas, paginaActual, visibles } = paginarFilas(registros, pagina, 25);

    return {
        sku,
        filtro,
        total: registros.length,
        totalPaginas,
        paginaActual,
        visibles,
        cambiarSku: (valor: string) => { setSku(valor); setPagina(1); },
        anterior: () => setPagina(paginaActual - 1),
        siguiente: () => setPagina(paginaActual + 1),
    };
}

/** Paginación local de las líneas vendidas sin regla de comisión. */
export function useLineasSinRegla(filas: PipelineBComisionLineaProducto[]) {
    const [pagina, setPagina] = useState(1);
    const { totalPaginas, paginaActual, visibles } = paginarFilas(filas, pagina, 5);

    return {
        totalPaginas,
        paginaActual,
        visibles,
        anterior: () => setPagina((prev) => Math.max(1, prev - 1)),
        siguiente: () => setPagina((prev) => Math.min(totalPaginas, prev + 1)),
    };
}
