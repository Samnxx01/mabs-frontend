/** @module Busqueda, filtros y paginacion del listado de Gestion de Productos. Sin llamadas al backend. */
import { useMemo, useState } from "react";
import type { ProductRow } from "@/app/services/admin/gestionProductosDatosService";

const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;
const PRODUCTOS_POR_PAGINA_DEFAULT = PRODUCTOS_POR_PAGINA_OPCIONES[0];

/** Filtra `productos` por texto, categoria y estado, y devuelve la pagina visible. */
export function useFiltrosListadoProductos(productos: ProductRow[]) {
    const [query, setQuery] = useState('');
    const [categoriaFiltro, setCategoriaFiltro] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState<'' | 'ACTIVOS' | 'INACTIVOS'>('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(PRODUCTOS_POR_PAGINA_DEFAULT);
    const filtered = useMemo(() => productos.filter((producto) => {
        const q = query.toLowerCase();
        if (categoriaFiltro && producto.categoriaId !== categoriaFiltro && producto.subcategoriaId !== categoriaFiltro) {
            return false;
        }
        if (estadoFiltro === 'ACTIVOS' && !producto.publicado)
            return false;
        if (estadoFiltro === 'INACTIVOS' && producto.publicado)
            return false;
        return (producto.nombre.toLowerCase().includes(q)
            || producto.categoria.toLowerCase().includes(q)
            || producto.tipo.toLowerCase().includes(q)
            || producto.sku.toLowerCase().includes(q));
    }), [productos, query, categoriaFiltro, estadoFiltro]);
    const totalPaginas = Math.max(1, Math.ceil(filtered.length / pageSize));
    // Si el filtro o un borrado reduce la lista, la página actual no puede quedar fuera de rango.
    const paginaActual = Math.min(page, totalPaginas);
    const inicioPagina = (paginaActual - 1) * pageSize;
    const productosPagina = useMemo(() => filtered.slice(inicioPagina, inicioPagina + pageSize), [filtered, inicioPagina, pageSize]);
    return {
        query,
        setQuery,
        categoriaFiltro,
        setCategoriaFiltro,
        estadoFiltro,
        setEstadoFiltro,
        setPage,
        pageSize,
        setPageSize,
        filtered,
        totalPaginas,
        paginaActual,
        inicioPagina,
        productosPagina,
    };
}
