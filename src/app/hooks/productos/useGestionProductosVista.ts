/**
 * @module Eventos y datos derivados de la vista de Gestión de Productos. No tiene estado ni efectos propios: usa el
 * estado de `useGestionProductos` (que recibe) y las funciones puras de `gestionProductosVistaService`. No hace
 * peticiones; lo único externo es reconectar el socket único y avisar con un toast.
 */
import { toast } from 'react-toastify';
import { useDialogosBajoDemanda } from '@/app/hooks/productos/useDialogosBajoDemanda';
import { useGestionProductos } from '@/app/hooks/useGestionProductos';
import { backendId, monedaCopId, type ProductRow } from '@/app/services/admin/gestionProductosDatosService';
import * as datos from '@/app/services/admin/gestionProductosVistaService';
import type { BackendCategoria } from '@/app/services/productosService';
import { reconectarSocket } from '@/app/socket/socketService';
import type { ImagenCardConfig } from '@/app/utils/imagenCard';

export function useGestionProductosVista(modelo: ReturnType<typeof useGestionProductos>) {
    const {
        realtimeConnected, setQuery, setPage, setCategoriaFiltro, setEstadoFiltro, setPageSize, setSeleccionados, filtered,
        seleccionados, categorias, setCategorias, setProductos, setProductosCatalogo, setForm, form, monedasCatalogoActivas,
        setCategoriaPadreSeleccionadaId, setCategoryForm, setSubcategoriasDraft, setTipoEditandoId, setTypeForm,
    } = modelo;
    const monedaPorCodigo = () => monedasCatalogoActivas.find((m) => m.monedas === form.moneda);
    return {
        onRealtimeClick: (): void => {
            if (!realtimeConnected) reconectarSocket();
            toast.info(realtimeConnected ? 'Visualización en tiempo real activa.' : 'Conexión en tiempo real inactiva. Intentando reconectar...');
        },
        // ── Filtros y paginación: todo cambio vuelve a la primera página ──
        onBuscar: (valor: string): void => { setQuery(valor); setPage(1); },
        onFiltrarCategoria: (valor: string): void => { setCategoriaFiltro(valor); setPage(1); },
        onFiltrarEstado: (valor: string): void => { setEstadoFiltro(valor as '' | 'ACTIVOS' | 'INACTIVOS'); setPage(1); },
        onLimpiarFiltros: (): void => { setCategoriaFiltro(''); setEstadoFiltro(''); setPage(1); },
        onPageSize: (valor: string): void => { setPageSize(Number(valor)); setPage(1); },
        // ── Selección múltiple sobre el filtro vigente ──
        todosSeleccionados: filtered.length > 0 && filtered.every((producto) => seleccionados.has(producto.id)),
        onSeleccionarTodos: (checked: boolean): void => setSeleccionados(checked ? new Set(filtered.map((producto) => producto.id)) : new Set()),
        onLimpiarSeleccion: (): void => setSeleccionados(new Set()),
        // ── Tamaños de imagen ya guardados por los diálogos ──
        onImagenCategoriaGuardada: (entidad: string, scope: string, itemId: string, config: unknown): void => {
            setCategorias((prev) => datos.aplicarImagenCategoria(prev, entidad, scope, itemId, config));
        },
        onImagenProductoGuardada: (scope: string, relacionId: string, config: ImagenCardConfig | null): void => {
            const aplicar = (items: ProductRow[]): ProductRow[] => datos.aplicarImagenProducto(items, scope, relacionId, config);
            setProductos(aplicar);
            setProductosCatalogo(aplicar);
        },
        // ── Formulario de producto ──
        /** Cambiar la categoría padre limpia la subcategoría. */
        onCategoriaForm: (id: string): void => {
            const categoria = categorias.find((item) => backendId(item) === id);
            setForm((prev) => ({ ...prev, categoriaId: id, categoria: categoria?.nombre || '', subcategoriaId: '', subcategoria: '' }));
        },
        onSubcategoriaForm: (id: string): void => {
            const subcategoria = categorias.find((item) => backendId(item) === id);
            setForm((prev) => ({ ...prev, subcategoriaId: id, subcategoria: subcategoria?.nombre || '' }));
        },
        monedaSeleccionada: (): string => form.monedaId || monedaPorCodigo()?.iud || monedaPorCodigo()?._id || '',
        onMonedaForm: (id: string): void => {
            const moneda = monedasCatalogoActivas.find((row) => monedaCopId(row) === id);
            setForm((prev) => ({ ...prev, monedaId: id, moneda: moneda?.monedas || prev.moneda }));
        },
        // ── Diálogos de categorías y tipos ──
        /** Elegir un padre existente limpia nombre y descripción del padre nuevo. */
        onCategoriaPadreDinamica: (value: string): void => {
            setCategoriaPadreSeleccionadaId(value);
            setCategoryForm((prev) => ({
                ...prev,
                nombre: value === '__new__' ? prev.nombre : '',
                descripcion: value === '__new__' ? prev.descripcion : '',
                padre: null,
            }));
        },
        onAgregarSubcategoria: (): void => setSubcategoriasDraft((prev) => [...prev, { nombre: '', descripcion: '', mediaFile: null }]),
        onCambiarSubcategoria: (index: number, campo: 'nombre' | 'descripcion', value: string): void => setSubcategoriasDraft((prev) => prev.map(
            (item, itemIndex) => itemIndex === index ? { ...item, [campo]: value } : item,
        )),
        onQuitarSubcategoria: (index: number): void => setSubcategoriasDraft((prev) => prev.filter((_, itemIndex) => itemIndex !== index)),
        onCancelarEdicionTipo: (): void => {
            setTipoEditandoId(null);
            setTypeForm({ nombre: '', codigo: '', descripcion: '' });
        },
        // ── Derivados ──
        categoriasPadreOrdenadas: (): BackendCategoria[] => datos.categoriasPadreOrdenadas(categorias),
        padresActivosOrdenados: (): BackendCategoria[] => datos.padresActivosOrdenados(categorias),
    };
}

/**
 * Entrada única de la pantalla: estado y acciones (`useGestionProductos`), eventos de la vista y la marca de diálogos
 * que ya deben montarse. No añade peticiones ni suscripciones propias.
 */
export function useGestionProductosPantalla() {
    const modelo = useGestionProductos();
    const vista = useGestionProductosVista(modelo);
    const dialogos = useDialogosBajoDemanda({
        alcance: modelo.openAlcanceReglasModal,
        catalogo: modelo.openCatalogoConfigModal,
        reglasContables: modelo.openReglasContablesModal,
        reglasVentas: modelo.openReglasVentasModal,
        secuencia: modelo.openVentaWompiSecuenciaModal,
    });
    return { ...modelo, vista, dialogos };
}
