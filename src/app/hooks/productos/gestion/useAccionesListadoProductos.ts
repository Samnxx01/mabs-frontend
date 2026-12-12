/** @module Acciones sobre filas del listado: publicar, destacar, afecta inventario y seleccion masiva. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { ProductRow, mapProduct } from "@/app/services/admin/gestionProductosDatosService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService from "@/app/services/productosService";
import { guardarEstadosVentaProducto } from '@/app/services/admin/productoEstadosVentaService';

/** Cada accion guarda en el backend y refleja el resultado en la lista local, sin recargar todo. */
export function useAccionesListadoProductos(setProductos: Dispatch<SetStateAction<ProductRow[]>>, recargar: () => Promise<unknown>) {
    const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
    const [aplicandoMasivo, setAplicandoMasivo] = useState(false);
    const onTogglePublished = async (producto: ProductRow): Promise<void> => {
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                estadoCatalogo: producto.publicado ? 'INACTIVO' : 'ACTIVO',
                soloRelacionVenta: true,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Producto ${producto.publicado ? 'despublicado' : 'publicado'} exitosamente`);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo actualizar el estado del producto.'));
        }
    };
    const onToggleDestacado = async (producto: ProductRow): Promise<void> => {
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                destacado: !producto.destacado,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Producto ${producto.destacado ? 'retirado de destacados' : 'marcado como destacado'}`);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo actualizar el destacado del producto.'));
        }
    };
    const onToggleAfectaInventario = async (producto: ProductRow): Promise<void> => {
        try {
            const updated = await productosService.actualizarProductoAdmin(producto.id, {
                afectaInventario: !producto.afectaInventario,
            });
            setProductos((prev) => prev.map((item) => item.id === producto.id ? mapProduct(updated) : item));
            toast.success(`Afecta inventario ${producto.afectaInventario ? 'desactivado' : 'activado'}`);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo actualizar "afecta inventario" del producto.'));
        }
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
            toast.error(mensajeErrorProducto(error, 'No se pudo aplicar "afecta inventario" de forma masiva.'));
        }
        finally {
            setAplicandoMasivo(false);
        }
    };
    /** Aplica estados exclusivamente a los productos marcados, en una unica transaccion del servidor. */
    const aplicarEstadoVentaMasivo = async (objetivo: 'imagenes' | 'relaciones', estado: boolean) => {
        if (!seleccionados.size || aplicandoMasivo) return;
        setAplicandoMasivo(true);
        try {
            const resultado = await guardarEstadosVentaProducto({ productoIds: [...seleccionados],
                ...(objetivo === 'imagenes' ? { estadoImagenes: estado } : { estadoRelacion: estado }) });
            await recargar();
            toast.success(`${objetivo === 'imagenes' ? resultado.imagenesActualizadas : resultado.relacionesActualizadas} ${objetivo === 'imagenes' ? 'imagen(es)' : 'relacion(es)'} ${estado ? 'activada(s)' : 'desactivada(s)'}.`);
            setSeleccionados(new Set());
        } catch (error) { toast.error(mensajeErrorProducto(error, 'No se pudieron aplicar los estados de forma masiva.')); }
        finally { setAplicandoMasivo(false); }
    };
    return {
        aplicarEstadoVentaMasivo,
        seleccionados,
        setSeleccionados,
        aplicandoMasivo,
        onTogglePublished,
        onToggleDestacado,
        onToggleAfectaInventario,
        alternarSeleccion,
        aplicarAfectaInventarioMasivo,
    };
}
