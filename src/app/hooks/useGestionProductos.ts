import { useProductoCatalogoConfig } from "@/app/hooks/useProductoCatalogoConfig";

import { ProductRow, mapProduct } from "@/app/services/admin/gestionProductosDatosService";

import pipelineBComisionService from "@/app/services/pipelineBComisionService";
import productosService from "@/app/services/productosService";
import type { ProductoImagenCardTarget } from "@/app/types/inventarioProductosPresentacion";

import { useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;
const PRODUCTOS_POR_PAGINA_DEFAULT = PRODUCTOS_POR_PAGINA_OPCIONES[0];
const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
import { useProductosDatos } from './productos/useProductosDatos';
import { useProductosCatalogos } from './productos/useProductosCatalogos';

import { useProductoEdicion } from './productos/useProductoEdicion';
/** Compone casos de carga, cat?logos, media y edici?n sin duplicar sus estados. */
export function useGestionProductos() {
    const operacionesEnCurso = useRef(new Set<string>());
    const { config: limitesCatalogo, load: reloadLimitesCatalogo } = useProductoCatalogoConfig();

    const {
        realtimeConnected,
        loading,
        productos,
        setProductos,
        productosCatalogo,
        setProductosCatalogo,
        categorias,
        setCategorias,
        tiposProducto,
        setTiposProducto,
        unidadesMedida,
        reglasContables,
        reglasVentas,
        loadData,
        obtenerStockKardexSku,
        productosConSku,
        monedasCatalogoActivas
    } = useProductosDatos();

    const [query, setQuery] = useState('');

    const [categoriaFiltro, setCategoriaFiltro] = useState('');

    const [estadoFiltro, setEstadoFiltro] = useState<'' | 'ACTIVOS' | 'INACTIVOS'>('');

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState<number>(PRODUCTOS_POR_PAGINA_DEFAULT);

    const [openReglasVentasModal, setOpenReglasVentasModal] = useState(false);

    const [openCatalogoConfigModal, setOpenCatalogoConfigModal] = useState(false);

    const [imagenCardTarget, setImagenCardTarget] = useState<ProductoImagenCardTarget | null>(null);

    const [openVentaWompiSecuenciaModal, setOpenVentaWompiSecuenciaModal] = useState(false);

    const [openAlcanceReglasModal, setOpenAlcanceReglasModal] = useState(false);

    const [openReglasContablesModal, setOpenReglasContablesModal] = useState(false);

    const [reencolandoPipelineB, setReencolandoPipelineB] = useState(false);

    const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());

    const [aplicandoMasivo, setAplicandoMasivo] = useState(false);

    const [tiposReglaVentaRefreshKey, setTiposReglaVentaRefreshKey] = useState(0);



    // Tope de imágenes por producto: parametrizable en "Configuración del catálogo".
    const MAX_PRODUCT_IMAGES = Math.max(1, Number(limitesCatalogo.imagenesMaxPorProducto) || 1);

    const {
        saving,
        dialogType,
        openDialog,
        setOpenDialog,
        openProductHelpDialog,
        setOpenProductHelpDialog,
        tiposReglaVenta,
        selected,
        form,
        setForm,
        pendingMedia,
        clearMediaSelection,
        activeExistingImages,
        activeExistingVideos,
        pendingVideosCount,
        totalImagesCount,
        totalVideosCount,
        remainingImageSlots,
        markMediaForRemoval,
        removePendingMedia,
        imagenUrlInputValue,
        onProductMediaFilesChange,
        precioMinimoCatalogo,
        detalleUnidadMedida,
        syncColoresPermitidos,
        closeDialog,
        onSelectProductSku,
        onCantidadColoresChange,
        onColorPermitidoChange,
        openAdd,
        onReglaContableChange,
        onReglaVentaChange,
        onReglaVentaValorChange,
        openEdit,
        openView,
        openDelete,
        onSave,
        onEliminar,
        onDelete,
        current
    } = useProductoEdicion({ productosCatalogo, tiposProducto, reglasContables, reglasVentas, unidadesMedida, monedasCatalogoActivas, loadData, setProductos, obtenerStockKardexSku, limitesCatalogo, MAX_PRODUCT_IMAGES, openReglasVentasModal, tiposReglaVentaRefreshKey });

    const {
        openCategoriesListDialog,
        setOpenCategoriesListDialog,
        openCategoryDialog,
        setOpenCategoryDialog,
        openTypeDialog,
        setOpenTypeDialog,
        categoryQuery,
        setCategoryQuery,
        categoriaImagenTarget,
        setCategoriaImagenTarget,
        categorySaving,
        categoryMediaFile,
        categoryMediaDuration,
        typeSaving,
        tipoEditandoId,
        setTipoEditandoId,
        categoryForm,
        setCategoryForm,
        categoryCreateMode,
        categoriaPadreSeleccionadaId,
        setCategoriaPadreSeleccionadaId,
        subcategoriasDraft,
        setSubcategoriasDraft,
        categoriaEdit,
        setCategoriaEdit,
        categoriaEditForm,
        setCategoriaEditForm,
        categoriaEditSaving,
        categoriaEditMediaFile,
        categoriaEditMediaDuration,
        categoriaEliminandoId,
        abrirEditarCategoria,
        guardarCategoriaEdit,
        eliminarCategoria,
        typeForm,
        setTypeForm,
        filteredCategorias,
        closeCategoryDialog,
        abrirCrearCategoriaPadre,
        abrirImagenCategoria,
        abrirCrearSubcategoria,
        onCategoryMediaFileChange,
        onCategoriaEditMediaFileChange,
        closeTypeDialog,
        onCreateCategory,
        onCreateType,
        editarTipoProducto,
        eliminarTipoProducto,
        onMediaSubcategoriaChange
    } = useProductosCatalogos({ categorias, setCategorias, tiposProducto, setTiposProducto, loadData, setForm });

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

    const onTogglePublished = async (producto: ProductRow): Promise<void> => {
        const clave = 'publicacion:' + producto.id;
        if (operacionesEnCurso.current.has(clave)) return;
        operacionesEnCurso.current.add(clave);
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                estadoCatalogo: producto.publicado ? 'INACTIVO' : 'ACTIVO',
                soloRelacionVenta: true,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Producto ${producto.publicado ? 'despublicado' : 'publicado'} exitosamente`);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo actualizar el estado del producto.'));
        }
        finally { operacionesEnCurso.current.delete(clave); }
    };

    const onToggleDestacado = async (producto: ProductRow): Promise<void> => {
        const clave = 'destacado:' + producto.id;
        if (operacionesEnCurso.current.has(clave)) return;
        operacionesEnCurso.current.add(clave);
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                destacado: !producto.destacado,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Producto ${producto.destacado ? 'retirado de destacados' : 'marcado como destacado'}`);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo actualizar el destacado del producto.'));
        }
        finally { operacionesEnCurso.current.delete(clave); }
    };

    const onToggleAfectaInventario = async (producto: ProductRow): Promise<void> => {
        const clave = 'inventario:' + producto.id;
        if (operacionesEnCurso.current.has(clave)) return;
        operacionesEnCurso.current.add(clave);
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                afectaInventario: !producto.afectaInventario,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Afecta inventario ${producto.afectaInventario ? 'desactivado' : 'activado'}`);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo actualizar "afecta inventario" del producto.'));
        }
        finally { operacionesEnCurso.current.delete(clave); }
    };

    const alternarSeleccion = (id: string): void => {
        setSeleccionados((prev) => {
            const siguiente = new Set(prev);
            if (siguiente.has(id))
                siguiente.delete(id);
            else
                siguiente.add(id);
            return siguiente;
        });
    };

    const aplicarAfectaInventarioMasivo = async (valor: boolean): Promise<void> => {
        const ids = Array.from(seleccionados);
        if (!ids.length)
            return;
        setAplicandoMasivo(true);
        try {
            const resultado = await productosService.actualizarAfectaInventarioMasivo(ids, valor);
            const idsSet = new Set(ids);
            setProductos((prev) => prev.map((item) => (idsSet.has(item.id) ? { ...item, afectaInventario: valor } : item)));
            setSeleccionados(new Set());
            toast.success(`Afecta inventario ${valor ? 'activado' : 'desactivado'} en ${resultado?.actualizados ?? 0} producto(s).`);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo aplicar "afecta inventario" de forma masiva.'));
        }
        finally {
            setAplicandoMasivo(false);
        }
    };

    const onSyncCollection = async (): Promise<void> => {
        const ok = await loadData();
        if (ok)
            toast.success('Productos sincronizados desde la coleccion.');
    };

    const reencolarPipelineB = async (): Promise<void> => {
        if (operacionesEnCurso.current.has('reencolar')) return;
        operacionesEnCurso.current.add('reencolar');
        setReencolandoPipelineB(true);
        try {
            const resultado = await pipelineBComisionService.reencolar({ scan: true, limit: 50, fixOrigen: true });
            toast.success(resultado.msg || `Reencolado completado: ${resultado.evaluadas} venta(s) evaluada(s).`);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo reencolar Pipeline B.'));
        }
        finally {
            operacionesEnCurso.current.delete('reencolar');
            setReencolandoPipelineB(false);
        }
    };

    return {
        onMediaSubcategoriaChange,
        realtimeConnected,
        query,
        setQuery,
        categoriaFiltro,
        setCategoriaFiltro,
        estadoFiltro,
        setEstadoFiltro,
        setPage,
        pageSize,
        setPageSize,
        loading,
        saving,
        dialogType,
        openDialog,
        setOpenDialog,
        openProductHelpDialog,
        setOpenProductHelpDialog,
        openCategoriesListDialog,
        setOpenCategoriesListDialog,
        openCategoryDialog,
        setOpenCategoryDialog,
        openTypeDialog,
        setOpenTypeDialog,
        categoryQuery,
        setCategoryQuery,
        productos,
        setProductos,
        setProductosCatalogo,
        categorias,
        setCategorias,
        tiposProducto,
        unidadesMedida,
        reglasContables,
        reglasVentas,
        openReglasVentasModal,
        setOpenReglasVentasModal,
        openCatalogoConfigModal,
        setOpenCatalogoConfigModal,
        imagenCardTarget,
        setImagenCardTarget,
        categoriaImagenTarget,
        setCategoriaImagenTarget,
        openVentaWompiSecuenciaModal,
        setOpenVentaWompiSecuenciaModal,
        openAlcanceReglasModal,
        setOpenAlcanceReglasModal,
        openReglasContablesModal,
        setOpenReglasContablesModal,
        reencolandoPipelineB,
        seleccionados,
        setSeleccionados,
        aplicandoMasivo,
        setTiposReglaVentaRefreshKey,
        limitesCatalogo,
        reloadLimitesCatalogo,
        MAX_PRODUCT_IMAGES,
        tiposReglaVenta,
        selected,
        form,
        setForm,
        pendingMedia,
        categorySaving,
        categoryMediaFile,
        categoryMediaDuration,
        typeSaving,
        tipoEditandoId,
        setTipoEditandoId,
        categoryForm,
        setCategoryForm,
        categoryCreateMode,
        categoriaPadreSeleccionadaId,
        setCategoriaPadreSeleccionadaId,
        subcategoriasDraft,
        setSubcategoriasDraft,
        categoriaEdit,
        setCategoriaEdit,
        categoriaEditForm,
        setCategoriaEditForm,
        categoriaEditSaving,
        categoriaEditMediaFile,
        categoriaEditMediaDuration,
        categoriaEliminandoId,
        abrirEditarCategoria,
        guardarCategoriaEdit,
        eliminarCategoria,
        typeForm,
        setTypeForm,
        loadData,
        clearMediaSelection,
        activeExistingImages,
        activeExistingVideos,
        pendingVideosCount,
        totalImagesCount,
        totalVideosCount,
        remainingImageSlots,
        markMediaForRemoval,
        removePendingMedia,
        imagenUrlInputValue,
        filtered,
        totalPaginas,
        paginaActual,
        inicioPagina,
        productosPagina,
        obtenerStockKardexSku,
        productosConSku,
        precioMinimoCatalogo,
        monedasCatalogoActivas,
        detalleUnidadMedida,
        syncColoresPermitidos,
        filteredCategorias,
        closeDialog,
        closeCategoryDialog,
        abrirCrearCategoriaPadre,
        abrirImagenCategoria,
        abrirCrearSubcategoria,
        onCategoryMediaFileChange,
        onCategoriaEditMediaFileChange,
        closeTypeDialog,
        onSelectProductSku,
        onProductMediaFilesChange,
        onCantidadColoresChange,
        onColorPermitidoChange,
        openAdd,
        onReglaContableChange,
        onReglaVentaChange,
        onReglaVentaValorChange,
        openEdit,
        openView,
        openDelete,
        onTogglePublished,
        onToggleDestacado,
        onToggleAfectaInventario,
        alternarSeleccion,
        aplicarAfectaInventarioMasivo,
        onSave,
        onEliminar,
        onDelete,
        onCreateCategory,
        onCreateType,
        editarTipoProducto,
        eliminarTipoProducto,
        current,
        onSyncCollection,
        reencolarPipelineB,
    };
}
