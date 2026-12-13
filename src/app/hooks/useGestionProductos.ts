/** @module Estado, efectos y eventos de GestionProductos. Delega calculos y reglas a servicios del dominio. */
import { useProductoCatalogoConfig } from "@/app/hooks/useProductoCatalogoConfig";
import { useTiposReglaVenta } from "@/app/hooks/useTiposReglaVenta";
import { useAccionesListadoProductos } from "@/app/hooks/productos/gestion/useAccionesListadoProductos";
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useCamposFormularioProducto } from "@/app/hooks/productos/gestion/useCamposFormularioProducto";
import { useCreacionCategoria } from "@/app/hooks/productos/gestion/useCreacionCategoria";
import { useDatosGestionProductos } from "@/app/hooks/productos/gestion/useDatosGestionProductos";
import { useEdicionCategoria } from "@/app/hooks/productos/gestion/useEdicionCategoria";
import { useFiltrosListadoProductos } from "@/app/hooks/productos/gestion/useFiltrosListadoProductos";
import { useMediaFormularioProducto } from "@/app/hooks/productos/gestion/useMediaFormularioProducto";
import { useTiposProductoGestion } from "@/app/hooks/productos/gestion/useTiposProductoGestion";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { EMPTY_PRODUCT, PLACEHOLDER, ProductRow, backendId, isBlobUrl, mapProduct, monedaCopId, resolverCodigoTipoProducto } from "@/app/services/admin/gestionProductosDatosService";
import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';
import * as productoReglas from "@/app/services/admin/gestionProductosReglasService";
import pipelineBComisionService from "@/app/services/pipelineBComisionService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService, { type BackendCategoria } from "@/app/services/productosService";
import type { CategoriaImagenTarget, ProductoImagenCardTarget } from "@/app/types/inventarioProductosPresentacion";
import { swalFire as Swal } from "@/lib/sweetalert";
import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";
type DialogType = 'add' | 'edit' | 'view' | 'delete';
/**
 * Estado y acciones de la pantalla Gestión de Productos.
 * Aqui quedan el formulario de producto (abrir, guardar, eliminar) y los modales de la pantalla; el resto lo componen
 * los hooks de `hooks/productos/gestion`: datos y recarga, filtros, media, campos del formulario, tipos,
 * categorias y acciones del listado.
 * Otros hooks: useProductoCatalogoConfig (límites), useTiposReglaVenta (solo con un formulario abierto) y
 * useRealtimeConnectionStatus. Sin caché.
 */
export function useGestionProductos() {
    const realtimeConnected = useRealtimeConnectionStatus();
    const [saving, setSaving] = useState(false);
    const [dialogType, setDialogType] = useState<DialogType>('view');
    const [openDialog, setOpenDialog] = useState(false);
    const [openProductHelpDialog, setOpenProductHelpDialog] = useState(false);
    const [openCategoriesListDialog, setOpenCategoriesListDialog] = useState(false);
    const [categoryQuery, setCategoryQuery] = useState('');
    const [openReglasVentasModal, setOpenReglasVentasModal] = useState(false);
    const [openCatalogoConfigModal, setOpenCatalogoConfigModal] = useState(false);
    const [imagenCardTarget, setImagenCardTarget] = useState<ProductoImagenCardTarget | null>(null);
    const [categoriaImagenTarget, setCategoriaImagenTarget] = useState<CategoriaImagenTarget | null>(null);
    const [openVentaWompiSecuenciaModal, setOpenVentaWompiSecuenciaModal] = useState(false);
    const [openAlcanceReglasModal, setOpenAlcanceReglasModal] = useState(false);
    const [openReglasContablesModal, setOpenReglasContablesModal] = useState(false);
    const [reencolandoPipelineB, setReencolandoPipelineB] = useState(false);
    const [tiposReglaVentaRefreshKey, setTiposReglaVentaRefreshKey] = useState(0);
    const { config: limitesCatalogo, load: reloadLimitesCatalogo } = useProductoCatalogoConfig();
    // Tope de imágenes por producto: parametrizable en "Configuración del catálogo".
    const MAX_PRODUCT_IMAGES = Math.max(1, Number(limitesCatalogo.imagenesMaxPorProducto) || 1);
    const { tipos: tiposReglaVenta } = useTiposReglaVenta({
        enabled: openDialog || openReglasVentasModal,
        refreshKey: tiposReglaVentaRefreshKey,
    });
    const [selected, setSelected] = useState<ProductRow | null>(null);
    const [form, setForm] = useState<ProductRow>(EMPTY_PRODUCT);
    const { loading, productos, setProductos, productosCatalogo, setProductosCatalogo, categorias, setCategorias, tiposProducto, setTiposProducto, unidadesMedida, reglasContables, reglasVentas, monedasCop, stockKardex, loadData } = useDatosGestionProductos();
    const { pendingMedia, removedMediaIds, seleccionarArchivos, ...media } = useMediaFormularioProducto(MAX_PRODUCT_IMAGES);
    const filtros = useFiltrosListadoProductos(productos);
    const obtenerStockKardexSku = useCallback((sku: string): number => stockKardex[String(sku || '').trim().toUpperCase()] || 0, [stockKardex]);
    /** Las reglas de venta se eligen y parametrizan por producto, no por asignacion masiva del catalogo. */
    const productosConSku = useMemo(() => productosCatalogo
        .filter((producto) => producto.sku.trim() && obtenerStockKardexSku(producto.sku) > 0)
        .sort((a, b) => a.nombre.localeCompare(b.nombre)), [productosCatalogo, obtenerStockKardexSku]);
    const precioMinimoCatalogo = useMemo(() => {
        if (!form.productoOrigenId)
            return 0;
        const origen = productosCatalogo.find((producto) => producto.id === form.productoOrigenId);
        return Number(origen?.precio ?? 0);
    }, [form.productoOrigenId, productosCatalogo]);
    const monedasCatalogoActivas = useMemo(() => monedasCop.filter((moneda) => moneda.estadoMoneda !== false), [monedasCop]);
    // Moneda por defecto (COP) al abrir el formulario sin moneda: se fija durante el render y converge porque `monedaId` queda lleno.
    if (openDialog && dialogType !== 'view' && !form.monedaId) {
        const cop = monedasCatalogoActivas.find((moneda) => moneda.monedas === 'COP');
        // Sin identificador no se fija nada: `monedaId` seguiría vacío y el ajuste se repetiría en cada render.
        if (cop && monedaCopId(cop)) {
            setForm((prev) => ({
                ...prev,
                monedaId: monedaCopId(cop),
                moneda: cop.monedas,
            }));
        }
    }
    const detalleUnidadMedida = (codigo: string) => productoReglas.detalleUnidadMedida(unidadesMedida, codigo);
    const { reglasMasivasProducto, ...campos } = useCamposFormularioProducto({ form, setForm, productosCatalogo, tiposProducto, reglasContables, reglasVentas });
    const filteredCategorias = useMemo(() => {
        const q = categoryQuery.trim().toLowerCase();
        return categorias
            .filter((categoria) => {
            if (Number(categoria.nivel || 1) !== 1)
                return false;
            if (!q)
                return true;
            const hijas = categorias.filter((item) => {
                const padre = typeof item.padre === 'object' && item.padre !== null
                    ? backendId(item.padre)
                    : String(item.padre || '');
                return padre === backendId(categoria);
            });
            return (String(categoria.nombre || '').toLowerCase().includes(q)
                || String(categoria.descripcion || '').toLowerCase().includes(q)
                || hijas.some((item) => String(item.nombre || '').toLowerCase().includes(q)));
        })
            .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
    }, [categorias, categoryQuery]);
    const creacionCategoria = useCreacionCategoria({ categorias, setCategorias, setForm });
    const edicionCategoria = useEdicionCategoria(loadData);
    const tipos = useTiposProductoGestion({ tiposProducto, setTiposProducto, setForm });
    const acciones = useAccionesListadoProductos(setProductos, loadData);
    // Otra sesion actualiza el listado sin reemplazar el borrador de un dialogo abierto.
    useParametrizacionRealtime(['productos', 'imagenes-productos'], loadData,
        !openDialog && !saving && !acciones.aplicandoMasivo);
    const closeDialog = (): void => {
        setOpenDialog(false);
        setSelected(null);
        setForm(EMPTY_PRODUCT);
        media.clearMediaSelection();
        setDialogType('view');
    };
    const abrirImagenCategoria = (item: BackendCategoria): void => {
        setCategoriaImagenTarget({
            entidad: Number(item.nivel) === 2 ? 'subcategoria' : 'categoria',
            itemId: backendId(item),
            nombre: item.nombre,
            imagenCard: item.imagenCard ?? null,
        });
    };
    const onProductMediaFilesChange = (files?: FileList | File[] | null): Promise<void> => seleccionarArchivos(files, form.media);
    const openAdd = (): void => {
        setForm({
            ...EMPTY_PRODUCT,
            reglasContables: reglasMasivasProducto(),
            reglasVentas: [],
        });
        media.clearMediaSelection();
        setDialogType('add');
        setOpenDialog(true);
    };
    const buildProductoPayload = () => productoReglas.buildProductoPayload(form, reglasVentas, tiposReglaVenta);
    const openEdit = (producto: ProductRow): void => {
        setForm({
            ...producto,
            tipo: resolverCodigoTipoProducto(producto.tipo, tiposProducto),
            imagen: isBlobUrl(producto.imagen) ? PLACEHOLDER : producto.imagen,
        });
        media.clearMediaSelection();
        setDialogType('edit');
        setOpenDialog(true);
    };
    const openView = async (producto: ProductRow): Promise<void> => {
        try {
            const detalle = await productosService.obtenerProductoAdmin(producto.id);
            setSelected(mapProduct(detalle));
            setDialogType('view');
            setOpenDialog(true);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo cargar el detalle del producto.'));
        }
    };
    const openDelete = (producto: ProductRow): void => {
        setSelected(producto);
        setDialogType('delete');
        setOpenDialog(true);
    };
    const onSave = async (): Promise<void> => {
        const error = productoReglas.validarGuardadoProducto(form, obtenerStockKardexSku(form.sku), limitesCatalogo, precioMinimoCatalogo, reglasVentas, tiposReglaVenta);
        if (error) {
            toast.error(error);
            return;
        }
        try {
            setSaving(true);
            if (dialogType === 'add') {
                const created = await productoMedia.guardarProductoConMedia('crear', '', buildProductoPayload(), pendingMedia, removedMediaIds);
                const createdRow = mapProduct(created);
                setProductos((prev) => [createdRow, ...prev]);
                toast.success('Producto creado exitosamente');
            }
            else {
                const updated = await productoMedia.guardarProductoConMedia('editar', form.id, buildProductoPayload(), pendingMedia, removedMediaIds);
                const updatedRow = mapProduct(updated);
                setProductos((prev) => prev.map((item) => item.id === form.id ? updatedRow : item));
                if (updated.cambiosReglasVentas?.length) {
                    const resumen = updated.cambiosReglasVentas
                        .map((c) => `${c.codigo}: ${c.valorAnterior ?? '—'}% → ${c.valorNuevo}%`)
                        .join(' · ');
                    toast.success(`Porcentajes actualizados: ${resumen}`);
                    if (updated.sincronizarCarritoRecomendado) {
                        toast.info('Los carritos activos deben sincronizarse para aplicar el nuevo porcentaje.');
                    }
                }
                else {
                    toast.success('Producto actualizado exitosamente');
                }
            }
            await loadData();
            closeDialog();
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo guardar el producto.'));
        }
        finally {
            setSaving(false);
        }
    };
    const onEliminar = (): void => {
        if (!selected?.id) {
            toast.error('No se pudo identificar el producto.');
            return;
        }
        Swal({
            title: '¿Eliminar producto?',
            text: 'Si el producto tiene movimientos de kardex no se eliminará: solo se desactivará. Sin movimientos se elimina de forma permanente.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, continuar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc2626',
        }).then(async (result) => {
            if (!result.isConfirmed)
                return;
            try {
                const { eliminadoFisicamente, msg } = await productosService.eliminarProductoAdmin(selected.id);
                setProductos((prev) => prev.filter((item) => item.id !== selected.id));
                toast.success(msg || (eliminadoFisicamente ? 'Producto eliminado correctamente' : 'Producto desactivado'));
                closeDialog();
            }
            catch (error) {
                toast.error(mensajeErrorProducto(error, 'No se pudo eliminar el producto.'));
            }
        });
    };
    const onDelete = (): void => {
        if (!selected?.id) {
            toast.error('No se pudo identificar el producto.');
            return;
        }
        if (!selected)
            return;
        Swal({
            title: '¿Estás seguro?',
            text: 'El producto se desactivará del catálogo.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sí, desactivar',
            cancelButtonText: 'Cancelar',
        }).then(async (result) => {
            if (!result.isConfirmed)
                return;
            try {
                await productosService.desactivarProductoAdmin(selected.id);
                setProductos((prev) => prev.filter((item) => item.id !== selected.id));
                toast.success('Producto desactivado correctamente');
                closeDialog();
            }
            catch (error) {
                toast.error(mensajeErrorProducto(error, 'No se pudo desactivar el producto.'));
            }
        });
    };
    const current = dialogType === 'view' ? selected : form;
    /** Relee solo media despues de cambiar estados, conservando los demas campos del borrador. */
    const refrescarEstadosVenta = async () => {
        const id = current?.id;
        await loadData();
        if (!id) return;
        const actualizado = mapProduct(await productosService.obtenerProductoAdmin(id));
        const campos = { imagen: actualizado.imagen, media: actualizado.media };
        setForm(prev => ({ ...prev, ...campos }));
        setSelected(prev => prev ? { ...prev, ...campos } : prev);
    };
    const onSyncCollection = async (): Promise<void> => {
        const ok = await loadData();
        if (ok)
            toast.success('Productos sincronizados desde la coleccion.');
    };
    const reencolarPipelineB = async (): Promise<void> => {
        setReencolandoPipelineB(true);
        try {
            const resultado = await pipelineBComisionService.reencolar({ scan: true, limit: 50, fixOrigen: true });
            toast.success(resultado.msg || `Reencolado completado: ${resultado.evaluadas} venta(s) evaluada(s).`);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo reencolar Pipeline B.'));
        }
        finally {
            setReencolandoPipelineB(false);
        }
    };
    return {
        refrescarEstadosVenta,
        ...media,
        ...filtros,
        ...campos,
        ...creacionCategoria,
        ...edicionCategoria,
        ...tipos,
        ...acciones,
        realtimeConnected,
        loading,
        saving,
        dialogType,
        openDialog,
        setOpenDialog,
        openProductHelpDialog,
        setOpenProductHelpDialog,
        openCategoriesListDialog,
        setOpenCategoriesListDialog,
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
        setTiposReglaVentaRefreshKey,
        limitesCatalogo,
        reloadLimitesCatalogo,
        MAX_PRODUCT_IMAGES,
        tiposReglaVenta,
        selected,
        form,
        setForm,
        pendingMedia,
        loadData,
        obtenerStockKardexSku,
        productosConSku,
        precioMinimoCatalogo,
        monedasCatalogoActivas,
        detalleUnidadMedida,
        filteredCategorias,
        closeDialog,
        abrirImagenCategoria,
        onProductMediaFilesChange,
        openAdd,
        openEdit,
        openView,
        openDelete,
        onSave,
        onEliminar,
        onDelete,
        current,
        onSyncCollection,
        reencolarPipelineB,
    };
}
