/** @module Generar y eliminar codigos de barras de los SKU, uno a uno o por lotes. */
import type { Dispatch, SetStateAction } from "react";
import { toast } from "react-toastify";
import { generarCodigoBarrasDesdeSkú, getProductoId, normalizarCodigoBarrasAlfanumerico } from "@/app/services/inventario/inventarioBarcodeService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { CatalogoSkuPantalla } from "./useCatalogoSkuPantalla";

/** Reflejan el cambio en las listas locales (activos e inactivos) sin volver a pedirlas. */
export function useCodigosBarrasSkuPantalla(catalogo: CatalogoSkuPantalla, puedeGestionarSku: boolean, setSaving: Dispatch<SetStateAction<boolean>>) {
    const { skuOptions, setProductosSku, setSkusInactivos, setCodigosRegistrados } = catalogo;
    const actualizarFilas = (cambiar: (item: BackendProducto) => BackendProducto): void => {
        setProductosSku((prev) => prev.map(cambiar));
        setSkusInactivos((prev) => prev.map(cambiar));
    };
    const eliminarCodigoBarrasCatalogo = async (productos: BackendProducto[]): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite eliminar codigos de barras.');
            return;
        }
        const resultados = await Promise.allSettled(productos.map(async (producto) => {
            const productoId = getProductoId(producto);
            if (!productoId)
                throw new Error(`Sin ID: ${producto.sku}`);
            await productosService.eliminarCodigoBarrasAdmin(productoId);
            return productoId;
        }));
        const exitosos = resultados
            .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
            .map((r) => r.value);
        const nFallidos = resultados.filter((r) => r.status === 'rejected').length;
        if (exitosos.length > 0) {
            const eliminadosSet = new Set(exitosos);
            actualizarFilas((item) => eliminadosSet.has(getProductoId(item)) ? { ...item, codigoBarras: undefined } : item);
            setCodigosRegistrados((prev) => {
                const next = new Set(prev);
                eliminadosSet.forEach((id) => next.delete(id));
                return next;
            });
        }
        if (nFallidos === 0)
            toast.success(`${exitosos.length} codigo(s) de barras eliminados.`);
        else
            toast.warning(`${exitosos.length} eliminados, ${nFallidos} fallaron.`);
    };
    const codigosBarrasEnUso = (): Set<string> => new Set(skuOptions
        .map((p) => normalizarCodigoBarrasAlfanumerico(String(p.codigoBarras || '')))
        .filter(Boolean));
    const generarCodigoSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite generar codigo de barras.');
            return;
        }
        try {
            setSaving(true);
            const codigoBarras = generarCodigoBarrasDesdeSkú(producto.sku || '', codigosBarrasEnUso());
            const actualizado = await productosService.actualizarProductoAdmin(productoId, { codigoBarras });
            actualizarFilas((item) => (getProductoId(item) === productoId ? { ...item, ...actualizado } : item));
            setCodigosRegistrados((prev) => new Set([...prev, productoId]));
            toast.success('Codigo de barras generado.');
        }
        catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo generar el codigo de barras.');
        }
        finally {
            setSaving(false);
        }
    };
    const generarCodigosMasivoSkuCatalogo = async (asignaciones: Array<{
        producto: BackendProducto;
        codigoBarras: string;
    }>): Promise<void> => {
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite generar codigos de barras.');
            return;
        }
        if (asignaciones.length === 0) {
            toast.info('No hay códigos para generar.');
            return;
        }
        // Tareas ya vienen pre-calculadas desde el modal de preview
        const tareas = asignaciones
            .map(({ producto, codigoBarras }) => {
            const productoId = getProductoId(producto);
            if (!productoId)
                return null;
            return { productoId, codigoBarras };
        })
            .filter((t): t is {
            productoId: string;
            codigoBarras: string;
        } => t !== null);
        if (tareas.length === 0)
            return;
        // 2. Toast de progreso en 2do plano — sin setSaving(true) para no bloquear la página
        let completados = 0;
        const toastId = toast.info(`Generando 0 / ${tareas.length} codigos de barras...`, { autoClose: false });
        // 3. Lotes de 15 para no saturar el pool de conexiones de MongoDB
        const LOTE = 15;
        const resultados: PromiseSettledResult<{
            productoId: string;
            actualizado: BackendProducto;
        }>[] = [];
        for (let i = 0; i < tareas.length; i += LOTE) {
            const lote = tareas.slice(i, i + LOTE);
            const loteResultados = await Promise.allSettled(lote.map(({ productoId, codigoBarras }) => productosService.actualizarProductoAdmin(productoId, { codigoBarras })
                .then((actualizado) => {
                completados += 1;
                toast.update(toastId, {
                    render: `Generando ${completados} / ${tareas.length} codigos de barras...`,
                });
                return { productoId, actualizado };
            })));
            resultados.push(...loteResultados);
        }
        // 4. Actualizar lista en un solo setState
        const exitosos = resultados
            .filter((r): r is PromiseFulfilledResult<{
            productoId: string;
            actualizado: BackendProducto;
        }> => r.status === 'fulfilled')
            .map((r) => r.value);
        if (exitosos.length > 0) {
            const mapa = new Map(exitosos.map(({ productoId, actualizado }) => [productoId, actualizado]));
            actualizarFilas((item) => {
                const id = getProductoId(item);
                return mapa.has(id) ? { ...item, ...mapa.get(id)! } : item;
            });
            setCodigosRegistrados((prev) => new Set([...prev, ...exitosos.map((e) => e.productoId)]));
        }
        const fallidos = tareas.length - exitosos.length;
        toast.dismiss(toastId);
        if (fallidos === 0) {
            toast.success(`${exitosos.length} codigo(s) de barras generados.`);
        }
        else {
            toast.warning(`${exitosos.length} generados, ${fallidos} fallaron.`);
        }
    };
    return {
        eliminarCodigoBarrasCatalogo,
        generarCodigoSkuCatalogo,
        generarCodigosMasivoSkuCatalogo,
    };
}
