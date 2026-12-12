/** @module Edicion y eliminacion de una categoria existente. */
import { useState } from "react";
import { toast } from "react-toastify";
import { backendId } from "@/app/services/admin/gestionProductosDatosService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService, { type BackendCategoria } from "@/app/services/productosService";
import { validarMediaCategoria } from "./validarMediaCategoria";

/** `loadData` vuelve a leer las listas despues de guardar o eliminar. */
export function useEdicionCategoria(loadData: () => Promise<boolean>) {
    const [categoriaEdit, setCategoriaEdit] = useState<BackendCategoria | null>(null);
    const [categoriaEditForm, setCategoriaEditForm] = useState({ nombre: '', descripcion: '', estado: true });
    const [categoriaEditSaving, setCategoriaEditSaving] = useState(false);
    const [categoriaEditMediaFile, setCategoriaEditMediaFile] = useState<File | null>(null);
    const [categoriaEditMediaDuration, setCategoriaEditMediaDuration] = useState<number | undefined>(undefined);
    const [categoriaEliminandoId, setCategoriaEliminandoId] = useState<string | null>(null);
    const abrirEditarCategoria = (categoria: BackendCategoria): void => {
        setCategoriaEdit(categoria);
        setCategoriaEditForm({
            nombre: categoria.nombre || '',
            descripcion: categoria.descripcion || '',
            estado: categoria.estado !== false,
        });
        setCategoriaEditMediaFile(null);
        setCategoriaEditMediaDuration(undefined);
    };
    const guardarCategoriaEdit = async (): Promise<void> => {
        if (!categoriaEdit)
            return;
        if (!categoriaEditForm.nombre.trim()) {
            toast.error('El nombre de la categoría es obligatorio.');
            return;
        }
        try {
            setCategoriaEditSaving(true);
            const id = backendId(categoriaEdit);
            await productosService.actualizarCategoria(id, {
                nombre: categoriaEditForm.nombre.trim(),
                descripcion: categoriaEditForm.descripcion.trim(),
                estado: categoriaEditForm.estado,
            });
            // Subir nueva media reemplaza la anterior (el backend desactiva la activa en la misma transacción).
            if (categoriaEditMediaFile) {
                await productosService.subirMediaCategoria(id, categoriaEditMediaFile, categoriaEditMediaDuration);
            }
            toast.success(`Categoría "${categoriaEditForm.nombre.trim().toUpperCase()}" actualizada.`);
            setCategoriaEdit(null);
            await loadData();
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo actualizar la categoría.'));
        }
        finally {
            setCategoriaEditSaving(false);
        }
    };
    const eliminarCategoria = async (categoria: BackendCategoria): Promise<void> => {
        const id = backendId(categoria);
        if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"? Solo se permite si no tiene subcategorías, productos ni reglas contables asociadas.`))
            return;
        try {
            setCategoriaEliminandoId(id);
            const { msg } = await productosService.eliminarCategoria(id);
            toast.success(msg || 'Categoría eliminada.');
            await loadData();
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo eliminar la categoría.'));
        }
        finally {
            setCategoriaEliminandoId(null);
        }
    };
    const onCategoriaEditMediaFileChange = async (file?: File): Promise<void> => {
        const valido = await validarMediaCategoria(file);
        if (!valido)
            return;
        setCategoriaEditMediaDuration(valido.duracion);
        setCategoriaEditMediaFile(valido.file);
    };
    return {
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
        onCategoriaEditMediaFileChange,
    };
}
