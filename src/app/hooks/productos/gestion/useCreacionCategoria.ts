/** @module Dialogo de creacion de categorias y subcategorias, con su media. */
import { useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { ProductRow, backendId } from "@/app/services/admin/gestionProductosDatosService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService, { type BackendCategoria, type CategoriaPayload } from "@/app/services/productosService";
import { validarMediaCategoria } from "./validarMediaCategoria";

interface CreacionCategoriaOpciones {
    categorias: BackendCategoria[];
    setCategorias: Dispatch<SetStateAction<BackendCategoria[]>>;
    setForm: Dispatch<SetStateAction<ProductRow>>;
}

/** Estado y acciones del dialogo. Agrega lo creado a la lista local sin recargar todo. */
export function useCreacionCategoria({ categorias, setCategorias, setForm }: CreacionCategoriaOpciones) {
    const [openCategoryDialog, setOpenCategoryDialog] = useState(false);
    const [categorySaving, setCategorySaving] = useState(false);
    const [categoryMediaFile, setCategoryMediaFile] = useState<File | null>(null);
    const [categoryMediaDuration, setCategoryMediaDuration] = useState<number | undefined>(undefined);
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
    const onCategoryMediaFileChange = async (file?: File): Promise<void> => {
        const valido = await validarMediaCategoria(file);
        if (!valido)
            return;
        setCategoryMediaDuration(valido.duracion);
        setCategoryMediaFile(valido.file);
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
                toast.error(mensajeErrorProducto(error, 'No se pudieron crear las subcategorías.'));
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
            toast.error(mensajeErrorProducto(error, 'No se pudo crear la categoría.'));
        }
        finally {
            setCategorySaving(false);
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
        openCategoryDialog,
        setOpenCategoryDialog,
        categorySaving,
        categoryMediaFile,
        categoryMediaDuration,
        categoryForm,
        setCategoryForm,
        categoryCreateMode,
        categoriaPadreSeleccionadaId,
        setCategoriaPadreSeleccionadaId,
        subcategoriasDraft,
        setSubcategoriasDraft,
        closeCategoryDialog,
        abrirCrearCategoriaPadre,
        abrirCrearSubcategoria,
        onCategoryMediaFileChange,
        onCreateCategory,
        onMediaSubcategoriaChange,
    };
}
