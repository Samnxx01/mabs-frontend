import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';
import type { ChangeEvent } from 'react';

import { ProductRow, backendId, resolverCodigoTipoProducto, tiposPersistidosUnicos } from "@/app/services/admin/gestionProductosDatosService";

import productosService, { type BackendCategoria, type BackendTipoProducto, type CategoriaPayload, type TipoProductoPayload } from "@/app/services/productosService";

import type { CategoriaImagenTarget } from "@/app/types/inventarioProductosPresentacion";
import { swalFire as Swal } from "@/lib/sweetalert";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import type { Dispatch, SetStateAction } from 'react';
import type { ProductosDatos } from './useProductosDatos';
type CatalogosContext = Pick<ProductosDatos, 'categorias' | 'setCategorias' | 'tiposProducto' | 'setTiposProducto' | 'loadData'> & { setForm: Dispatch<SetStateAction<ProductRow>> };
const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
export function useProductosCatalogos({ categorias, setCategorias, tiposProducto, setTiposProducto, loadData, setForm }: CatalogosContext) {

    const [openCategoriesListDialog, setOpenCategoriesListDialog] = useState(false);

    const [openCategoryDialog, setOpenCategoryDialog] = useState(false);

    const [openTypeDialog, setOpenTypeDialog] = useState(false);

    const [categoryQuery, setCategoryQuery] = useState('');

    const [categoriaImagenTarget, setCategoriaImagenTarget] = useState<CategoriaImagenTarget | null>(null);

    const [categorySaving, setCategorySaving] = useState(false);

    const [categoryMediaFile, setCategoryMediaFile] = useState<File | null>(null);

    const [categoryMediaDuration, setCategoryMediaDuration] = useState<number | undefined>(undefined);

    const [typeSaving, setTypeSaving] = useState(false);

    const [tipoEditandoId, setTipoEditandoId] = useState<string | null>(null);

    const [categoryForm, setCategoryForm] = useState<CategoriaPayload>({
        nombre: '',
        descripcion: '',
        padre: null,
    });

    const [categoryCreateMode, setCategoryCreateMode] = useState<'parent' | 'subcategory'>('parent');

    const [categoriaPadreSeleccionadaId, setCategoriaPadreSeleccionadaId] = useState('__new__');

    const [subcategoriasDraft, setSubcategoriasDraft] = useState<Array<{
        nombre: string;
        descripcion: string;
        mediaFile: File | null;
        mediaDuration?: number;
    }>>([]);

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
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar la categoría.');
        }
        finally {
            setCategoriaEditSaving(false);
        }
    };

    const eliminarCategoria = async (categoria: BackendCategoria): Promise<void> => {
        const id = backendId(categoria);
        const confirmacion = await Swal({
            title: '¿Eliminar categoría?',
            text: `Se eliminará la categoría "${categoria.nombre}". Solo se permite si no tiene subcategorías, productos ni reglas contables asociadas.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Eliminar',
            cancelButtonText: 'Cancelar',
            focusCancel: true,
            target: document.activeElement?.closest('[role="dialog"]') as HTMLElement || document.body,
        });
        if (!confirmacion.isConfirmed)
            return;
        try {
            setCategoriaEliminandoId(id);
            const { msg } = await productosService.eliminarCategoria(id);
            toast.success(msg || 'Categoría eliminada.');
            await loadData();
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la categoría.');
        }
        finally {
            setCategoriaEliminandoId(null);
        }
    };

    const [typeForm, setTypeForm] = useState<TipoProductoPayload>({
        nombre: '',
        codigo: '',
        descripcion: '',
    });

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

    const closeCategoryDialog = (): void => {
        setOpenCategoryDialog(false);
        setCategoryCreateMode('parent');
        setCategoriaPadreSeleccionadaId('__new__');
        setCategoryForm({
            nombre: '',
            descripcion: '',
            padre: null,
        });
        setCategoryMediaFile(null);
        setCategoryMediaDuration(undefined);
        setSubcategoriasDraft([]);
    };

    const abrirCrearCategoriaPadre = (): void => {
        setCategoryCreateMode('parent');
        setCategoriaPadreSeleccionadaId('__new__');
        setCategoryForm({ nombre: '', descripcion: '', padre: null });
        setSubcategoriasDraft([]);
        setOpenCategoryDialog(true);
    };

    const abrirImagenCategoria = (item: BackendCategoria): void => {
        setCategoriaImagenTarget({
            entidad: Number(item.nivel) === 2 ? 'subcategoria' : 'categoria',
            itemId: backendId(item),
            nombre: item.nombre,
            imagenCard: item.imagenCard ?? null,
        });
    };

    const abrirCrearSubcategoria = (categoriaPadre: BackendCategoria): void => {
        setCategoryCreateMode('subcategory');
        setCategoriaPadreSeleccionadaId(backendId(categoriaPadre));
        setCategoryForm({
            nombre: '',
            descripcion: '',
            padre: backendId(categoriaPadre),
        });
        setOpenCategoryDialog(true);
    };

    /** Valida imagen/video (máx. 10 s) para media de categoría; retorna null si no pasa. */
    const validarMediaCategoria = async (file?: File): Promise<{
        file: File;
        duracion?: number;
    } | null> => {
        try {
            return await productoMedia.validarArchivoCategoria(file);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo validar la duracion del video.'));
            return null;
        }
    };

    const onCategoryMediaFileChange = async (file?: File): Promise<void> => {
        const valido = await validarMediaCategoria(file);
        if (!valido)
            return;
        setCategoryMediaDuration(valido.duracion);
        setCategoryMediaFile(valido.file);
    };

    const onCategoriaEditMediaFileChange = async (file?: File): Promise<void> => {
        const valido = await validarMediaCategoria(file);
        if (!valido)
            return;
        setCategoriaEditMediaDuration(valido.duracion);
        setCategoriaEditMediaFile(valido.file);
    };

    const closeTypeDialog = (): void => {
        setOpenTypeDialog(false);
        setTypeForm({
            nombre: '',
            codigo: '',
            descripcion: '',
        });
        setTipoEditandoId(null);
    };

    const onCreateCategory = async (): Promise<void> => {
        if (categoryCreateMode === 'parent' && categoriaPadreSeleccionadaId !== '__new__') {
            const subcategoriasValidas = subcategoriasDraft.filter((item) => item.nombre.trim());
            if (!subcategoriasValidas.length) {
                toast.error('Agrega al menos una subcategoría con nombre.');
                return;
            }
            try {
                setCategorySaving(true);
                const creadas: BackendCategoria[] = [];
                for (const subcategoria of subcategoriasValidas) {
                    const creada = await productosService.crearCategoria({
                        nombre: subcategoria.nombre.trim(),
                        descripcion: subcategoria.descripcion.trim(),
                        padre: categoriaPadreSeleccionadaId,
                    });
                    const subcategoriaId = backendId(creada);
                    if (subcategoria.mediaFile && subcategoriaId) {
                        const media = await productosService.subirMediaCategoria(subcategoriaId, subcategoria.mediaFile, subcategoria.mediaDuration);
                        creadas.push({ ...creada, media });
                    }
                    else {
                        creadas.push(creada);
                    }
                }
                if (categoryMediaFile) {
                    await productosService.subirMediaCategoria(categoriaPadreSeleccionadaId, categoryMediaFile, categoryMediaDuration);
                }
                setCategorias((prev) => [...prev, ...creadas].sort((a, b) => (String(a.nombre || '').localeCompare(String(b.nombre || '')))));
                toast.success(`${creadas.length} subcategoría(s) parametrizadas correctamente`);
                closeCategoryDialog();
            }
            catch (error) {
                toast.error(errorMessage(error, 'No se pudieron crear las subcategorías.'));
            }
            finally {
                setCategorySaving(false);
            }
            return;
        }
        if (!categoryForm.nombre?.trim()) {
            toast.error('El nombre de la categoría es obligatorio.');
            return;
        }
        try {
            setCategorySaving(true);
            const created = await productosService.crearCategoria({
                nombre: categoryForm.nombre,
                descripcion: categoryForm.descripcion || '',
                padre: categoryForm.padre || null,
            });
            const createdId = backendId(created);
            let createdWithMedia = created;
            if (categoryMediaFile && createdId) {
                const media = await productosService.subirMediaCategoria(createdId, categoryMediaFile, categoryMediaDuration);
                createdWithMedia = { ...created, media };
            }
            const subcategoriasCreadas: BackendCategoria[] = [];
            if (categoryCreateMode === 'parent' && createdId) {
                for (const subcategoria of subcategoriasDraft) {
                    const nombre = subcategoria.nombre.trim();
                    if (!nombre)
                        continue;
                    const creada = await productosService.crearCategoria({
                        nombre,
                        descripcion: subcategoria.descripcion.trim(),
                        padre: createdId,
                    });
                    const subcategoriaId = backendId(creada);
                    if (subcategoria.mediaFile && subcategoriaId) {
                        const media = await productosService.subirMediaCategoria(subcategoriaId, subcategoria.mediaFile, subcategoria.mediaDuration);
                        subcategoriasCreadas.push({ ...creada, media });
                    }
                    else {
                        subcategoriasCreadas.push(creada);
                    }
                }
            }
            const nextCategorias = [...categorias, createdWithMedia, ...subcategoriasCreadas].sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
            setCategorias(nextCategorias);
            setForm((prev) => ({ ...prev, categoriaId: backendId(created), categoria: created.nombre }));
            toast.success(subcategoriasCreadas.length
                ? `Categoría padre y ${subcategoriasCreadas.length} subcategoría(s) creadas correctamente`
                : 'Categoría creada correctamente');
            closeCategoryDialog();
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo crear la categoría.'));
        }
        finally {
            setCategorySaving(false);
        }
    };

    const onCreateType = async (): Promise<void> => {
        if (typeof typeForm.afectaInventario !== 'boolean') {
            toast.error('Selecciona si el tipo afecta inventario.');
            return;
        }
        if (!typeForm.nombre?.trim()) {
            toast.error('El nombre del tipo es obligatorio.');
            return;
        }
        try {
            setTypeSaving(true);
            const payload = {
                afectaInventario: typeForm.afectaInventario,
                nombre: typeForm.nombre,
                codigo: typeForm.codigo || undefined,
                descripcion: typeForm.descripcion || '',
            };
            const saved = tipoEditandoId
                ? await productosService.actualizarTipoProducto(tipoEditandoId, payload)
                : await productosService.crearTipoProducto(payload);
            const nextTipos = tiposPersistidosUnicos([
                ...tiposProducto.filter((tipo) => backendId(tipo) !== tipoEditandoId),
                saved,
            ])
                .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
            setTiposProducto(nextTipos);
            setForm((prev) => ({
                ...prev,
                tipo: resolverCodigoTipoProducto(saved.codigo || saved.nombre || '', nextTipos),
            }));
            toast.success(tipoEditandoId ? 'Tipo actualizado correctamente' : 'Tipo creado correctamente');
            setTypeForm({ nombre: '', codigo: '', descripcion: '' });
            setTipoEditandoId(null);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo crear el tipo de producto.'));
        }
        finally {
            setTypeSaving(false);
        }
    };

    const editarTipoProducto = (tipo: BackendTipoProducto): void => {
        setTipoEditandoId(backendId(tipo));
        setTypeForm({
            nombre: tipo.nombre || '',
            codigo: tipo.codigo || '',
            afectaInventario: tipo.afectaInventario,
            descripcion: tipo.descripcion || '',
        });
    };

    const eliminarTipoProducto = async (tipo: BackendTipoProducto): Promise<void> => {
        const id = backendId(tipo);
        if (!id)
            return;
        const confirmacion = await Swal({
            title: '¿Desactivar tipo de producto?',
            text: tipo.nombre,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Desactivar',
            cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed)
            return;
        try {
            setTypeSaving(true);
            await productosService.eliminarTipoProducto(id);
            setTiposProducto((prev) => prev.filter((item) => backendId(item) !== id));
            if (tipoEditandoId === id) {
                setTipoEditandoId(null);
                setTypeForm({ nombre: '', codigo: '', descripcion: '' });
            }
            toast.success('Tipo desactivado correctamente');
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo desactivar el tipo.'));
        }
        finally {
            setTypeSaving(false);
        }
    };

    const onMediaSubcategoriaChange = (index: number, e: ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        void (async () => {
            if (!file)
                return;
            const media = await validarMediaCategoria(file);
            if (!media) {
                e.target.value = '';
                return;
            }
            setSubcategoriasDraft((prev) => prev.map((item, itemIndex) => itemIndex === index
                ? {
                    ...item,
                    mediaFile: media.file,
                    mediaDuration: media.duracion,
                }
                : item));
        })();
    };
    return {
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
        setCategorySaving,
        categoryMediaFile,
        setCategoryMediaFile,
        categoryMediaDuration,
        setCategoryMediaDuration,
        typeSaving,
        setTypeSaving,
        tipoEditandoId,
        setTipoEditandoId,
        categoryForm,
        setCategoryForm,
        categoryCreateMode,
        setCategoryCreateMode,
        categoriaPadreSeleccionadaId,
        setCategoriaPadreSeleccionadaId,
        subcategoriasDraft,
        setSubcategoriasDraft,
        categoriaEdit,
        setCategoriaEdit,
        categoriaEditForm,
        setCategoriaEditForm,
        categoriaEditSaving,
        setCategoriaEditSaving,
        categoriaEditMediaFile,
        setCategoriaEditMediaFile,
        categoriaEditMediaDuration,
        setCategoriaEditMediaDuration,
        categoriaEliminandoId,
        setCategoriaEliminandoId,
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
        validarMediaCategoria,
        onCategoryMediaFileChange,
        onCategoriaEditMediaFileChange,
        closeTypeDialog,
        onCreateCategory,
        onCreateType,
        editarTipoProducto,
        eliminarTipoProducto,
        onMediaSubcategoriaChange,
    };
}
