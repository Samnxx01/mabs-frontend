/** @module Desactivar, reactivar y eliminar SKU, uno a uno o en bloque. */
import type { Dispatch, SetStateAction } from "react";
import { toast } from "react-toastify";
import { getProductoId } from "@/app/services/inventario/inventarioBarcodeService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { CatalogoSkuPantalla } from "./useCatalogoSkuPantalla";

/** Todas exigen alcance de tenant (`puedeGestionarSku`); el backend vuelve a validarlo. */
export function useActivacionSkuPantalla(catalogo: CatalogoSkuPantalla, puedeGestionarSku: boolean, setSaving: Dispatch<SetStateAction<boolean>>) {
    const { setProductosSku, setSkusInactivos } = catalogo;
    const desactivarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite desactivar SKU.');
            return;
        }
        if (!window.confirm(`Deseas desactivar el SKU ${producto.sku || producto.nombre}?`))
            return;
        try {
            setSaving(true);
            await productosService.desactivarProductoAdmin(productoId);
            setProductosSku((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            setSkusInactivos((prev) => [...prev.filter((item) => getProductoId(item) !== productoId), { ...producto, estadoProducto: false, estadoCatalogo: 'INACTIVO' }]);
            toast.success('SKU desactivado.');
        }
        catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo desactivar el SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const reactivarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite reactivar SKU.');
            return;
        }
        try {
            setSaving(true);
            // Sin `soloRelacionVenta`: el backend sincroniza estadoCatalogo y estadoProducto del producto de inventario.
            await productosService.actualizarProductoAdmin(productoId, { estadoCatalogo: 'ACTIVO' });
            setSkusInactivos((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            setProductosSku((prev) => [...prev.filter((item) => getProductoId(item) !== productoId), { ...producto, estadoProducto: true, estadoCatalogo: 'ACTIVO' }]);
            toast.success('SKU reactivado.');
        }
        catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo reactivar el SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const eliminarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar SKU.');
            return;
        }
        try {
            setSaving(true);
            await productosService.eliminarProductoAdmin(productoId);
            setProductosSku((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            setSkusInactivos((prev) => prev.filter((item) => getProductoId(item) !== productoId));
            toast.success('SKU eliminado.');
        }
        catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo eliminar el SKU.');
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const eliminarSkusCatalogoMasivo = async (productos: BackendProducto[]): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar SKU.');
            return;
        }
        toast.info(`Eliminación masiva iniciada para ${productos.length} SKU(s). Se validarán las transacciones antes de eliminar.`);
        setSaving(true);
        try {
            const resultados = new Array<PromiseSettledResult<string>>(productos.length);
            let siguienteIndice = 0;
            const eliminarSiguiente = async (): Promise<void> => {
                while (siguienteIndice < productos.length) {
                    const indice = siguienteIndice;
                    siguienteIndice += 1;
                    const producto = productos[indice];
                    const productoId = getProductoId(producto);
                    try {
                        if (!productoId)
                            throw new Error(`Sin ID: ${producto.sku}`);
                        await productosService.eliminarProductoAdmin(productoId);
                        resultados[indice] = { status: 'fulfilled', value: productoId };
                    }
                    catch (reason) {
                        resultados[indice] = { status: 'rejected', reason };
                    }
                }
            };
            const concurrencia = Math.min(8, productos.length);
            await Promise.all(Array.from({ length: concurrencia }, () => eliminarSiguiente()));
            const exitosos = resultados
                .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
                .map((r) => r.value);
            const fallidos = resultados.flatMap((resultado, index) => (resultado.status === 'rejected'
                ? [{
                        sku: productos[index]?.sku || productos[index]?.nombre || 'SKU desconocido',
                        motivo: resultado.reason?.message || 'No se pudo eliminar.',
                    }]
                : []));
            if (exitosos.length > 0) {
                const eliminadosSet = new Set(exitosos);
                setProductosSku((prev) => prev.filter((item) => !eliminadosSet.has(getProductoId(item))));
                setSkusInactivos((prev) => prev.filter((item) => !eliminadosSet.has(getProductoId(item))));
            }
            if (fallidos.length === 0) {
                toast.success(`${exitosos.length} SKU(s) eliminados.`);
            }
            else {
                const detalle = fallidos
                    .slice(0, 3)
                    .map(({ sku, motivo }) => `${sku}: ${motivo}`)
                    .join(' | ');
                const adicionales = fallidos.length > 3 ? ` | y ${fallidos.length - 3} más` : '';
                toast.warning(`${exitosos.length} eliminados, ${fallidos.length} no permitidos. ${detalle}${adicionales}`);
            }
        }
        finally {
            setSaving(false);
        }
    };
    return {
        desactivarSkuCatalogo,
        reactivarSkuCatalogo,
        eliminarSkuCatalogo,
        eliminarSkusCatalogoMasivo,
    };
}
