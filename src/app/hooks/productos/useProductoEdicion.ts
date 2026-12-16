import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';

import { useTiposReglaVenta } from "@/app/hooks/useTiposReglaVenta";
import { EMPTY_PRODUCT, PLACEHOLDER, ProductRow, isBlobUrl, mapProduct, monedaCopId, resolverCodigoTipoProducto } from "@/app/services/admin/gestionProductosDatosService";
import * as productoReglas from "@/app/services/admin/gestionProductosReglasService";

import productosService from "@/app/services/productosService";

import { swalFire as Swal } from "@/lib/sweetalert";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

import { useProductoMedia } from './useProductoMedia';
import type { ProductosDatos } from './useProductosDatos';
import type { ProductoCatalogoLimites } from '@/app/services/productosService';
type EdicionContext = Pick<ProductosDatos, 'productosCatalogo' | 'tiposProducto' | 'reglasContables' | 'reglasVentas' | 'unidadesMedida' | 'monedasCatalogoActivas' | 'loadData' | 'setProductos' | 'obtenerStockKardexSku'> & { limitesCatalogo: ProductoCatalogoLimites; MAX_PRODUCT_IMAGES: number; openReglasVentasModal: boolean; tiposReglaVentaRefreshKey: number };

const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
type DialogType = 'add' | 'edit' | 'view' | 'delete';
export function useProductoEdicion({ productosCatalogo, tiposProducto, reglasContables, reglasVentas, unidadesMedida, monedasCatalogoActivas, loadData, setProductos, obtenerStockKardexSku, limitesCatalogo, MAX_PRODUCT_IMAGES, openReglasVentasModal, tiposReglaVentaRefreshKey }: EdicionContext) {
    const activa = useRef(false);
    const dialogoActual = useRef(0);
    const escrituraEnCurso = useRef(false);
    useEffect(() => {
        activa.current = true;
        return () => { activa.current = false; dialogoActual.current++; };
    }, []);

    const [saving, setSaving] = useState(false);

    const [dialogType, setDialogType] = useState<DialogType>('view');

    const [openDialog, setOpenDialog] = useState(false);

    const [openProductHelpDialog, setOpenProductHelpDialog] = useState(false);

    const { tipos: tiposReglaVenta } = useTiposReglaVenta({
        enabled: openDialog || openReglasVentasModal,
        refreshKey: tiposReglaVentaRefreshKey,
    });

    const [selected, setSelected] = useState<ProductRow | null>(null);

    const [form, setForm] = useState<ProductRow>(EMPTY_PRODUCT);

    const {
        pendingMedia,
        removedMediaIds,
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
        onProductMediaFilesChange
    } = useProductoMedia({ form, MAX_PRODUCT_IMAGES });

    const reglasMasivasProducto = (categoriaId = '') => productoReglas.reglasMasivasProducto(reglasContables, categoriaId);

    const precioMinimoCatalogo = useMemo(() => {
        if (!form.productoOrigenId)
            return 0;
        const origen = productosCatalogo.find((producto) => producto.id === form.productoOrigenId);
        return Number(origen?.precio ?? 0);
    }, [form.productoOrigenId, productosCatalogo]);

    useEffect(() => {
        if (!openDialog || dialogType === 'view')
            return;
        if (form.monedaId)
            return;
        const cop = monedasCatalogoActivas.find((moneda) => moneda.monedas === 'COP');
        if (!cop)
            return;
        setForm((prev) => ({
            ...prev,
            monedaId: monedaCopId(cop),
            moneda: cop.monedas,
        }));
    }, [openDialog, dialogType, form.monedaId, monedasCatalogoActivas]);

    const detalleUnidadMedida = (codigo: string) => productoReglas.detalleUnidadMedida(unidadesMedida, codigo);

    const syncColoresPermitidos = (cantidad: number, coloresActuales: ProductRow['coloresPermitidos'] = form.coloresPermitidos) => productoReglas.syncColoresPermitidos(cantidad, coloresActuales);

    const closeDialog = (): void => {
        dialogoActual.current++;
        setOpenDialog(false);
        setSelected(null);
        setForm(EMPTY_PRODUCT);
        clearMediaSelection();
        setDialogType('view');
    };

    const onSelectProductSku = (value: string): void => {
        const producto = productosCatalogo.find((item) => item.sku === value);
        if (!producto) {
            setForm((prev) => ({ ...prev, sku: value }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            sku: producto.sku,
            productoOrigenId: producto.id,
            manejaVentas: true,
            nombre: producto.nombre,
            categoriaId: producto.categoriaId,
            categoria: producto.categoria,
            subcategoriaId: producto.subcategoriaId,
            subcategoria: producto.subcategoria,
            tipo: resolverCodigoTipoProducto(producto.tipo, tiposProducto),
            moneda: producto.moneda,
            monedaId: producto.monedaId,
            precio: producto.precio,
            unidadMedida: producto.unidadMedida,
            stockMinimo: producto.stockMinimo,
            cantidadColoresRender: producto.cantidadColoresRender,
            coloresPermitidos: syncColoresPermitidos(producto.cantidadColoresRender, producto.coloresPermitidos),
            reglasContables: producto.reglasContables.length ? producto.reglasContables : reglasMasivasProducto(producto.categoriaId),
            reglasVentas: producto.reglasVentas,
            descripcion: producto.descripcion,
            descripcionCorta: producto.descripcionCorta,
            imagen: producto.imagen,
            publicado: producto.publicado,
            destacado: producto.destacado,
            afectaInventario: producto.afectaInventario,
            estadoCatalogo: producto.estadoCatalogo,
        }));
    };

    const onCantidadColoresChange = (cantidad: number): void => {
        setForm((prev) => ({
            ...prev,
            cantidadColoresRender: cantidad,
            coloresPermitidos: syncColoresPermitidos(cantidad, prev.coloresPermitidos),
        }));
    };

    const onColorPermitidoChange = (index: number, field: 'nombre' | 'valor', value: string): void => {
        setForm((prev) => ({
            ...prev,
            coloresPermitidos: prev.coloresPermitidos.map((color, colorIndex) => (colorIndex === index ? { ...color, [field]: value } : color)),
        }));
    };

    const openAdd = (): void => {
        dialogoActual.current++;
        setForm({
            ...EMPTY_PRODUCT,
            reglasContables: reglasMasivasProducto(),
            reglasVentas: [],
        });
        clearMediaSelection();
        setDialogType('add');
        setOpenDialog(true);
    };

    const onReglaContableChange = (codigo: string, checked: boolean): void => {
        setForm((prev) => {
            const codigoNorm = codigo.trim().toUpperCase();
            const sinRegla = prev.reglasContables.filter((regla) => regla.codigo !== codigoNorm);
            return {
                ...prev,
                reglasContables: checked ? [...sinRegla, { codigo: codigoNorm, aplica: true }] : sinRegla,
            };
        });
    };

    const onReglaVentaChange = (codigo: string, checked: boolean): void => {
        setForm((prev) => {
            const codigoNorm = codigo.trim().toUpperCase();
            const sinRegla = prev.reglasVentas.filter((regla) => regla.codigo !== codigoNorm);
            if (!checked) {
                return { ...prev, reglasVentas: sinRegla };
            }
            const catalogo = reglasVentas.find((regla) => String(regla.codigo || '').toUpperCase() === codigoNorm);
            const existente = prev.reglasVentas.find((regla) => regla.codigo === codigoNorm);
            return {
                ...prev,
                reglasVentas: [
                    ...sinRegla,
                    {
                        codigo: codigoNorm,
                        aplica: true,
                        reglaVentaId: catalogo?.iud || catalogo?._id || null,
                        valor: Number.isFinite(Number(existente?.valor)) ? Number(existente?.valor) : undefined,
                    },
                ],
            };
        });
    };

    const onReglaVentaValorChange = (codigo: string, raw: string): void => {
        const codigoNorm = codigo.trim().toUpperCase();
        const parsed = Number(raw);
        if (raw.trim() !== '' && !Number.isFinite(parsed))
            return;
        setForm((prev) => ({
            ...prev,
            reglasVentas: prev.reglasVentas.map((regla) => (regla.codigo === codigoNorm
                ? { ...regla, valor: raw.trim() === '' ? undefined : parsed }
                : regla)),
        }));
    };

    const buildProductoPayload = () => productoReglas.buildProductoPayload(form, reglasVentas, tiposReglaVenta);

    const openEdit = (producto: ProductRow): void => {
        dialogoActual.current++;
        setForm({
            ...producto,
            tipo: resolverCodigoTipoProducto(producto.tipo, tiposProducto),
            imagen: isBlobUrl(producto.imagen) ? PLACEHOLDER : producto.imagen,
        });
        clearMediaSelection();
        setDialogType('edit');
        setOpenDialog(true);
    };

    const openView = async (producto: ProductRow): Promise<void> => {
        const turno = ++dialogoActual.current;
        try {
            const detalle = await productosService.obtenerProductoAdmin(producto.id);
            if (!activa.current || turno !== dialogoActual.current) return;
            setSelected(mapProduct(detalle));
            setDialogType('view');
            setOpenDialog(true);
        }
        catch (error) {
            if (activa.current && turno === dialogoActual.current) toast.error(errorMessage(error, 'No se pudo cargar el detalle del producto.'));
        }
    };

    const openDelete = (producto: ProductRow): void => {
        dialogoActual.current++;
        setSelected(producto);
        setDialogType('delete');
        setOpenDialog(true);
    };

    const onSave = async (): Promise<void> => {
        if (escrituraEnCurso.current) return;
        const turno = dialogoActual.current;
        const error = productoReglas.validarGuardadoProducto(form, obtenerStockKardexSku(form.sku), limitesCatalogo, precioMinimoCatalogo, reglasVentas, tiposReglaVenta);
        if (error) {
            toast.error(error);
            return;
        }
        escrituraEnCurso.current = true;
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
            if (activa.current && turno === dialogoActual.current) closeDialog();
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo guardar el producto.'));
        }
        finally {
            escrituraEnCurso.current = false;
            if (activa.current) setSaving(false);
        }
    };

    const onEliminar = (): void => {
        if (!selected?.id) {
            toast.error('No se pudo identificar el producto.');
            return;
        }
        if (escrituraEnCurso.current) return;
        escrituraEnCurso.current = true;
        const turno = dialogoActual.current;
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
                if (activa.current && turno === dialogoActual.current) closeDialog();
            }
            catch (error) {
                toast.error(errorMessage(error, 'No se pudo eliminar el producto.'));
            }
        }).finally(() => { escrituraEnCurso.current = false; });
    };

    const onDelete = (): void => {
        if (!selected?.id) {
            toast.error('No se pudo identificar el producto.');
            return;
        }
        if (!selected)
            return;
        if (escrituraEnCurso.current) return;
        escrituraEnCurso.current = true;
        const turno = dialogoActual.current;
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
                if (activa.current && turno === dialogoActual.current) closeDialog();
            }
            catch (error) {
                toast.error(errorMessage(error, 'No se pudo desactivar el producto.'));
            }
        }).finally(() => { escrituraEnCurso.current = false; });
    };

    const current = dialogType === 'view' ? selected : form;
 return {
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
 };
}
