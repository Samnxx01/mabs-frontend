import type React from 'react';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { swalFire as Swal } from '@/lib/sweetalert';
import {
    categoriaParaEdicion,
    CATEGORIAS_INICIALES,
    crearCategoriaVacia,
    filtrarCategorias,
    fijarDestacado,
    guardarCategoria,
    quitarCategoria,
    type Categoria,
    type ModoCategoria,
} from '@/app/services/admin/categoriasUtil';
import { leerArchivoComoDataUrl } from '@/app/services/archivos/leerArchivoComoDataUrl';

/** Estado y acciones del mantenimiento local de categorías. */
export function useGestionCategorias() {
    const [query, setQuery] = useState<string>('');
    const [openDialog, setOpenDialog] = useState<boolean>(false);
    const [selectedCategory, setSelectedCategory] = useState<Categoria | null>(null);
    const [dialogType, setDialogType] = useState<ModoCategoria>('add');
    const [categorias, setCategorias] = useState<Categoria[]>(CATEGORIAS_INICIALES);

    // Funciones para manejar acciones
    const handleAdd = (): void => {
        setSelectedCategory(crearCategoriaVacia());
        setDialogType('add');
        setOpenDialog(true);
    };

    const handleEdit = (categoria: Categoria): void => {
        setSelectedCategory(categoriaParaEdicion(categoria));
        setDialogType('edit');
        setOpenDialog(true);
    };

    const handleDelete = (categoria: Categoria): void => {
        Swal({
            title: '¿Estás seguro?',
            text: "No podrás revertir esta acción",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Sí, eliminar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                setCategorias(prev => quitarCategoria(prev, categoria.id));
                Swal({
                    title: '¡Eliminado!',
                    text: 'La categoría ha sido eliminada.',
                    icon: 'success'
                });
            }
        });
    };

    const handleToggleDestacado = (id: string, currentStatus: boolean): void => {
        setCategorias(prev => fijarDestacado(prev, id, !currentStatus));
        toast.success(`Categoría ${currentStatus ? 'removida de' : 'marcada como'} destacada`);
    };

    const handleSave = (): void => {
        if (!selectedCategory?.nombre.trim()) {
            toast.error('El nombre de la categoría es obligatorio.');
            return;
        }

        setCategorias(prev => guardarCategoria(prev, selectedCategory, dialogType));
        toast.success(dialogType === 'add' ? 'Categoría creada exitosamente' : 'Categoría actualizada exitosamente');
        setOpenDialog(false);
    };

    const handleClose = (): void => {
        setOpenDialog(false);
        setSelectedCategory(null);
    };

    // Manejar la carga de imagen en el diálogo
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        if (file) {
            leerArchivoComoDataUrl(file, (imagenPreview) => {
                setSelectedCategory(prev => prev ? ({ ...prev, imagen: file, imagenPreview }) : null);
            });
        }
    };

    /** Aplica un cambio parcial a la categoría abierta en el diálogo. */
    const editarSeleccionada = (cambios: Partial<Categoria>): void => {
        setSelectedCategory(prev => prev ? ({ ...prev, ...cambios }) : null);
    };
    const handleNombreChange = (e: React.ChangeEvent<HTMLInputElement>): void => editarSeleccionada({ nombre: e.target.value });
    const handleNivelChange = (e: React.ChangeEvent<HTMLInputElement>): void => editarSeleccionada({ nivel: parseInt(e.target.value) || 1 });

    return {
        query,
        setQuery,
        openDialog,
        setOpenDialog,
        selectedCategory,
        handleNombreChange,
        handleNivelChange,
        dialogType,
        filteredCategorias: filtrarCategorias(categorias, query),
        handleAdd,
        handleEdit,
        handleDelete,
        handleToggleDestacado,
        handleSave,
        handleClose,
        handleImageChange,
    };
}
