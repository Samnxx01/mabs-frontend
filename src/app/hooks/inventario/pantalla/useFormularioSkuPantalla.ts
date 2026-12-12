/** @module Alta y edicion de un SKU, seleccion desde el catalogo y lectura del escaner. */
import { useCallback, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { useBarcodeScanner } from "@/app/hooks/useBarcodeScanner";
import { getProductoId } from "@/app/services/inventario/inventarioBarcodeService";
import { MovimientoForm, skuFormInicial } from "@/app/services/inventario/inventarioFormulariosService";
import { prepararSkuInventario } from "@/app/services/inventario/inventarioSkuService";
import inventarioService from "@/app/services/inventarioService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { CatalogoSkuPantalla } from "./useCatalogoSkuPantalla";
import type { StockKardexPantalla } from "./useStockKardexPantalla";

interface FormularioSkuOpciones {
    catalogo: CatalogoSkuPantalla;
    existencias: StockKardexPantalla;
    activeTab: InventarioTabValue;
    puedeGestionarSku: boolean;
    setSaving: Dispatch<SetStateAction<boolean>>;
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
}

/** El escaner filtra el catalogo si esta abierto; si no, abre el detalle del codigo leido. */
export function useFormularioSkuPantalla({ catalogo, existencias, activeTab, puedeGestionarSku, setSaving, setMovimientoForm }: FormularioSkuOpciones) {
    const { productosSku, setProductosSku, codigosBarrasExistentes, skuForm, setSkuForm, skuEditandoId, setSkuEditandoId, setSkuModalOpen, skuCatalogoOpen, setSkuCatalogoOpen, setFiltroEscaner, setCodigoEscaneadoDetalle, setCodigosRegistrados } = catalogo;
    const { stockFiltro, bodegaVistaStock, aplicarFiltroStock, refrescarStockResumen, resolverStockKardexSku } = existencias;
    const crearSku = async (): Promise<void> => {
        let preparado: ReturnType<typeof prepararSkuInventario>;
        try {
            preparado = prepararSkuInventario(skuForm, skuEditandoId, productosSku, codigosBarrasExistentes);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el SKU.');
            return;
        }
        const { sku, payloadBase } = preparado;
        try {
            setSaving(true);
            if (skuEditandoId) {
                const updated = await productosService.actualizarProductoAdmin(skuEditandoId, payloadBase);
                const updatedId = getProductoId(updated);
                setProductosSku((prev) => [...prev.filter((producto) => getProductoId(producto) !== updatedId), updated]);
                setSkuEditandoId(null);
                setSkuForm(skuFormInicial);
                setSkuModalOpen(false);
                if (activeTab === 'stock' && (stockFiltro.sku.trim() || bodegaVistaStock.trim())) {
                    await aplicarFiltroStock();
                }
                else {
                    await refrescarStockResumen();
                }
                toast.success('SKU actualizado.');
                return;
            }
            const created = await productosService.crearProductoAdmin({
                sku,
                ...payloadBase,
            });
            const createdId = getProductoId(created);
            setProductosSku((prev) => [...prev.filter((producto) => getProductoId(producto) !== createdId), created]);
            setMovimientoForm((prev) => ({ ...prev, sku: created.sku || sku }));
            setSkuForm(skuFormInicial);
            setSkuModalOpen(false);
            toast.success('SKU creado y seleccionado.');
        }
        catch (error) {
            console.error(skuEditandoId ? 'Error actualizando SKU:' : 'Error creando SKU:', error);
            toast.error(error instanceof Error
                ? error.message.replace(/^\[\d+\]\s*/, '')
                : skuEditandoId ? 'No se pudo actualizar el SKU.' : 'No se pudo crear el SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const abrirModalSkuCatalogo = (): void => {
        setSkuCatalogoOpen(true);
        productosService.listarCodigosBarrasRegistrados()
            .then(setCodigosRegistrados)
            .catch(() => { });
    };
    const handleCodigoEscaneado = useCallback((codigo: string): void => {
        if (skuCatalogoOpen) {
            setFiltroEscaner(codigo);
            return;
        }
        setCodigoEscaneadoDetalle(codigo);
    }, [skuCatalogoOpen, setFiltroEscaner, setCodigoEscaneadoDetalle]);
    useBarcodeScanner(handleCodigoEscaneado);
    const abrirModalCrearSku = (): void => {
        setSkuEditandoId(null);
        setSkuForm(skuFormInicial);
        setSkuModalOpen(true);
    };
    const editarSkuCatalogo = async (producto: BackendProducto): Promise<void> => {
        const productoId = getProductoId(producto);
        if (!productoId) {
            toast.error('No se encontro el ID del SKU.');
            return;
        }
        if (!puedeGestionarSku) {
            toast.error('Tu scope no permite editar SKU.');
            return;
        }
        try {
            setSaving(true);
            const sku = String(producto.sku || '').trim().toUpperCase();
            const stockRows = await inventarioService.stockActual({ sku });
            const stockKardex = resolverStockKardexSku(sku, stockRows);
            setSkuEditandoId(productoId);
            setSkuForm({
                sku,
                codigoBarras: String(producto.codigoBarras || ''),
                nombre: String(producto.nombre || ''),
                precio: producto.precio != null ? String(producto.precio) : '',
                tipo: String(producto.tipo || 'FISICO'),
                unidadMedida: String(producto.unidadMedida || 'UNIDAD'),
                stockMinimo: String(Number(producto.stockMinimo || 0)),
                stockKardex: String(stockKardex),
                descripcion: String(producto.descripcion || producto.descripcionCorta || ''),
            });
            setSkuCatalogoOpen(false);
            setSkuModalOpen(true);
        }
        catch (error) {
            console.error('Error cargando stock kardex para edicion:', error);
            toast.error('No se pudo cargar el stock kardex del SKU.');
        }
        finally {
            setSaving(false);
        }
    };
    const cerrarModalSku = (open: boolean): void => {
        setSkuModalOpen(open);
        if (!open) {
            setSkuEditandoId(null);
            setSkuForm(skuFormInicial);
        }
    };
    const seleccionarSkuCatalogo = (producto: BackendProducto): void => {
        const sku = String(producto.sku || '').trim().toUpperCase();
        if (!sku)
            return;
        setMovimientoForm((prev) => ({ ...prev, sku }));
        setSkuCatalogoOpen(false);
        toast.success(`SKU ${sku} seleccionado.`);
    };
    return {
        crearSku,
        abrirModalSkuCatalogo,
        abrirModalCrearSku,
        editarSkuCatalogo,
        cerrarModalSku,
        seleccionarSkuCatalogo,
    };
}
