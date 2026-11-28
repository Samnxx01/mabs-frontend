import type { PendingProductMedia } from '@/app/services/admin/gestionProductosMediaService';
import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';
import type { ChangeEvent } from 'react';
/** @module Estado, efectos y eventos de GestionProductos. Delega calculos y reglas a servicios del dominio. */
import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";
import { useProductoCatalogoConfig } from "@/app/hooks/useProductoCatalogoConfig";
import { useTiposReglaVenta } from "@/app/hooks/useTiposReglaVenta";
import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { EMPTY_PRODUCT, PLACEHOLDER, ProductRow, backendId, isBlobUrl, mapProduct, monedaCopId, resolverCodigoTipoProducto, stockKardexPorSku, tiposPersistidosUnicos } from "@/app/services/admin/gestionProductosDatosService";
import * as productoReglas from "@/app/services/admin/gestionProductosReglasService";
import inventarioService, { type InventarioUnidadMedida, type MonedaCopOption } from "@/app/services/inventarioService";
import pipelineBComisionService from "@/app/services/pipelineBComisionService";
import productosService, { type BackendCategoria, type BackendTipoProducto, type CategoriaPayload, type TipoProductoPayload } from "@/app/services/productosService";
import reglasContablesService, { type ReglaContable } from "@/app/services/reglasContablesService";
import reglasVentasService, { type ReglaVenta } from "@/app/services/reglasVentasService";
import type { CategoriaImagenTarget, ProductoImagenCardTarget } from "@/app/types/inventarioProductosPresentacion";
import { swalFire as Swal } from "@/lib/sweetalert";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
type DialogType = 'add' | 'edit' | 'view' | 'delete';
const PRODUCTOS_POR_PAGINA_OPCIONES = [10, 25, 50] as const;
const PRODUCTOS_POR_PAGINA_DEFAULT = PRODUCTOS_POR_PAGINA_OPCIONES[0];
const mediaRowId = (item: {
    iud?: string;
    _id?: string;
    url?: string;
}): string => String(item.iud || item._id || item.url || '');
const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
/**
 * Estado y acciones de la pantalla Gestión de Productos.
 * Services: productosService, inventarioService (unidades, stock, monedas), reglasContablesService,
 * reglasVentasService, pipelineBComisionService; media y reglas en services/admin/gestionProductos*.
 * Hooks: useProductoCatalogoConfig (límites), useTiposReglaVenta (solo con un formulario abierto),
 * useInventarioRealtime y useRealtimeConnectionStatus.
 * Carga: loadData pide 9 lecturas en paralelo al montar, tras un evento de inventario y tras guardar. Si una falla
 * (salvo reglas de venta y monedas) no se actualiza ninguna y se avisa con un toast. Entrega `loading`, `saving`,
 * las listas y las acciones. Al desmontar revoca las URL temporales de media. Sin caché.
 */
export function useGestionProductos() {
    const realtimeConnected = useRealtimeConnectionStatus();
    const [query, setQuery] = useState('');
    const [categoriaFiltro, setCategoriaFiltro] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState<'' | 'ACTIVOS' | 'INACTIVOS'>('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(PRODUCTOS_POR_PAGINA_DEFAULT);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dialogType, setDialogType] = useState<DialogType>('view');
    const [openDialog, setOpenDialog] = useState(false);
    const [openProductHelpDialog, setOpenProductHelpDialog] = useState(false);
    const [openCategoriesListDialog, setOpenCategoriesListDialog] = useState(false);
    const [openCategoryDialog, setOpenCategoryDialog] = useState(false);
    const [openTypeDialog, setOpenTypeDialog] = useState(false);
    const [categoryQuery, setCategoryQuery] = useState('');
    const [productos, setProductos] = useState<ProductRow[]>([]);
    const [productosCatalogo, setProductosCatalogo] = useState<ProductRow[]>([]);
    const [categorias, setCategorias] = useState<BackendCategoria[]>([]);
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [unidadesMedida, setUnidadesMedida] = useState<InventarioUnidadMedida[]>([]);
    const [reglasContables, setReglasContables] = useState<ReglaContable[]>([]);
    const [reglasVentas, setReglasVentas] = useState<ReglaVenta[]>([]);
    const [monedasCop, setMonedasCop] = useState<MonedaCopOption[]>([]);
    const [openReglasVentasModal, setOpenReglasVentasModal] = useState(false);
    const [openCatalogoConfigModal, setOpenCatalogoConfigModal] = useState(false);
    const [imagenCardTarget, setImagenCardTarget] = useState<ProductoImagenCardTarget | null>(null);
    const [categoriaImagenTarget, setCategoriaImagenTarget] = useState<CategoriaImagenTarget | null>(null);
    const [openVentaWompiSecuenciaModal, setOpenVentaWompiSecuenciaModal] = useState(false);
    const [openAlcanceReglasModal, setOpenAlcanceReglasModal] = useState(false);
    const [openReglasContablesModal, setOpenReglasContablesModal] = useState(false);
    const [reencolandoPipelineB, setReencolandoPipelineB] = useState(false);
    const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
    const [aplicandoMasivo, setAplicandoMasivo] = useState(false);
    const [tiposReglaVentaRefreshKey, setTiposReglaVentaRefreshKey] = useState(0);
    const { config: limitesCatalogo, load: reloadLimitesCatalogo } = useProductoCatalogoConfig();
    // Tope de imágenes por producto: parametrizable en "Configuración del catálogo".
    const MAX_PRODUCT_IMAGES = Math.max(1, Number(limitesCatalogo.imagenesMaxPorProducto) || 1);
    const { tipos: tiposReglaVenta } = useTiposReglaVenta({
        enabled: openDialog || openReglasVentasModal,
        refreshKey: tiposReglaVentaRefreshKey,
    });
    const [stockKardex, setStockKardex] = useState<Record<string, number>>({});
    const [selected, setSelected] = useState<ProductRow | null>(null);
    const [form, setForm] = useState<ProductRow>(EMPTY_PRODUCT);
    const [pendingMedia, setPendingMedia] = useState<PendingProductMedia[]>([]);
    const [removedMediaIds, setRemovedMediaIds] = useState<string[]>([]);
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
        if (!window.confirm(`¿Eliminar la categoría "${categoria.nombre}"? Solo se permite si no tiene subcategorías, productos ni reglas contables asociadas.`))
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
    const loadData = async (): Promise<boolean> => {
        try {
            setLoading(true);
            const [productosResp, productosCatalogoResp, categoriasResp, tiposResp, unidadesResp, stockActualResp, reglasResp, reglasVentasResult, monedasResp] = await Promise.all([
                productosService.listarProductosVentasAdmin(),
                productosService.listarProductosAdmin(),
                productosService.listarCategorias(),
                productosService.listarTiposProducto(),
                inventarioService.listarUnidadesMedida(),
                inventarioService.stockActual(),
                reglasContablesService.listarActivas({ alcance: 'PRODUCTOS' }),
                reglasVentasService.listarActivas().then((data) => ({ ok: true as const, data })).catch((error) => ({ ok: false as const, error })),
                inventarioService.listarMonedasCop().catch(() => [] as MonedaCopOption[]),
            ]);
            setProductos(productosResp.map(mapProduct));
            setProductosCatalogo(productosCatalogoResp.map(mapProduct));
            // Los tamaños guardados con el formato antiguo (alto/ancho) ya no aplican: categorías y
            // subcategorías son círculos con diámetro. Se descartan para no marcarlos como personalizados.
            setCategorias(categoriasResp.map((categoria) => (categoria.imagenCard?.diametroMovil != null && categoria.imagenCard?.diametroEscritorio != null
                ? categoria
                : { ...categoria, imagenCard: null })));
            setTiposProducto(tiposPersistidosUnicos(tiposResp));
            setUnidadesMedida(unidadesResp);
            setReglasContables(reglasResp);
            setMonedasCop(monedasResp);
            if (reglasVentasResult.ok) {
                setReglasVentas(reglasVentasResult.data);
            }
            else {
                setReglasVentas([]);
            }
            setStockKardex(stockKardexPorSku(stockActualResp));
            return true;
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudieron cargar los productos.'));
            return false;
        }
        finally {
            setLoading(false);
        }
    };
    useInventarioRealtime(async (evento) => {
        const scopes = new Set(evento.scopes || []);
        if (scopes.has('catalogos')
            || scopes.has('configuracion')
            || scopes.has('stock')
            || scopes.has('compras')
            || scopes.has('movimientos')) {
            await loadData();
        }
    });
    useEffect(() => {
        void loadData();
    }, []);
    useEffect(() => () => {
        pendingMedia.forEach((item) => {
            if (isBlobUrl(item.previewUrl))
                URL.revokeObjectURL(item.previewUrl);
        });
    }, [pendingMedia]);
    const clearMediaSelection = (): void => {
        pendingMedia.forEach((item) => {
            if (isBlobUrl(item.previewUrl))
                URL.revokeObjectURL(item.previewUrl);
        });
        setPendingMedia([]);
        setRemovedMediaIds([]);
    };
    const activeExistingImages = (media: ProductRow['media'] = []): NonNullable<ProductRow['media']> => (media || []).filter((item) => item.tipo === 'image' && !removedMediaIds.includes(mediaRowId(item)));
    const activeExistingVideos = (media: ProductRow['media'] = []): NonNullable<ProductRow['media']> => (media || []).filter((item) => item.tipo === 'video' && !removedMediaIds.includes(mediaRowId(item)));
    const pendingImagesCount = pendingMedia.filter((item) => item.kind === 'image').length;
    const pendingVideosCount = pendingMedia.filter((item) => item.kind === 'video').length;
    const totalImagesCount = (media: ProductRow['media'] = []): number => activeExistingImages(media).length + pendingImagesCount;
    const totalVideosCount = (media: ProductRow['media'] = []): number => activeExistingVideos(media).length + pendingVideosCount;
    const remainingImageSlots = (media: ProductRow['media'] = []): number => Math.max(0, MAX_PRODUCT_IMAGES - totalImagesCount(media));
    const markMediaForRemoval = (mediaId: string): void => {
        if (!mediaId)
            return;
        setRemovedMediaIds((prev) => (prev.includes(mediaId) ? prev : [...prev, mediaId]));
    };
    const removePendingMedia = (pendingId: string): void => {
        setPendingMedia((prev) => {
            const target = prev.find((item) => item.id === pendingId);
            if (target && isBlobUrl(target.previewUrl))
                URL.revokeObjectURL(target.previewUrl);
            return prev.filter((item) => item.id !== pendingId);
        });
    };
    const imagenUrlInputValue = (imagen: string): string => {
        if (pendingImagesCount > 0)
            return '';
        if (imagen === PLACEHOLDER || isBlobUrl(imagen))
            return '';
        return imagen;
    };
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
    const obtenerStockKardexSku = (sku: string): number => stockKardex[String(sku || '').trim().toUpperCase()] || 0;
    const reglasMasivasProducto = (categoriaId = '') => productoReglas.reglasMasivasProducto(reglasContables, categoriaId);
    /** Las reglas de venta se eligen y parametrizan por producto, no por asignacion masiva del catalogo. */
    const productosConSku = useMemo(() => productosCatalogo
        .filter((producto) => producto.sku.trim() && obtenerStockKardexSku(producto.sku) > 0)
        .sort((a, b) => a.nombre.localeCompare(b.nombre)), [productosCatalogo, stockKardex]);
    const precioMinimoCatalogo = useMemo(() => {
        if (!form.productoOrigenId)
            return 0;
        const origen = productosCatalogo.find((producto) => producto.id === form.productoOrigenId);
        return Number(origen?.precio ?? 0);
    }, [form.productoOrigenId, productosCatalogo]);
    const monedasCatalogoActivas = useMemo(() => monedasCop.filter((moneda) => moneda.estadoMoneda !== false), [monedasCop]);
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
    const closeDialog = (): void => {
        setOpenDialog(false);
        setSelected(null);
        setForm(EMPTY_PRODUCT);
        clearMediaSelection();
        setDialogType('view');
    };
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
    const onProductMediaFilesChange = async (files?: FileList | File[] | null): Promise<void> => {
        const { accepted, errors } = await productoMedia.seleccionarMediaProducto(files, remainingImageSlots(form.media), totalVideosCount(form.media) >= 1 ? 0 : 1, MAX_PRODUCT_IMAGES);
        errors.forEach(message => toast.error(message));
        if (!accepted.length)
            return;
        setPendingMedia((prev) => [...prev, ...accepted]);
        toast.success(accepted.length === 1
            ? 'Archivo listo para subir al guardar.'
            : `${accepted.length} archivos listos para subir al guardar.`);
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
        try {
            const detalle = await productosService.obtenerProductoAdmin(producto.id);
            setSelected(mapProduct(detalle));
            setDialogType('view');
            setOpenDialog(true);
        }
        catch (error) {
            toast.error(errorMessage(error, 'No se pudo cargar el detalle del producto.'));
        }
    };
    const openDelete = (producto: ProductRow): void => {
        setSelected(producto);
        setDialogType('delete');
        setOpenDialog(true);
    };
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
            toast.error(errorMessage(error, 'No se pudo actualizar el estado del producto.'));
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
            toast.error(errorMessage(error, 'No se pudo actualizar el destacado del producto.'));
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
            toast.error(errorMessage(error, 'No se pudo actualizar "afecta inventario" del producto.'));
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
            toast.error(errorMessage(error, 'No se pudo aplicar "afecta inventario" de forma masiva.'));
        }
        finally {
            setAplicandoMasivo(false);
        }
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
            toast.error(errorMessage(error, 'No se pudo guardar el producto.'));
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
                toast.error(errorMessage(error, 'No se pudo eliminar el producto.'));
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
                toast.error(errorMessage(error, 'No se pudo desactivar el producto.'));
            }
        });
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
    const current = dialogType === 'view' ? selected : form;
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
            toast.error(errorMessage(error, 'No se pudo reencolar Pipeline B.'));
        }
        finally {
            setReencolandoPipelineB(false);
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
