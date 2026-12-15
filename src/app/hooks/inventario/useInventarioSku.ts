import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { generarCodigoBarrasDesdeSkú, getProductoId, normalizarCodigoBarrasAlfanumerico } from "@/app/services/inventario/inventarioBarcodeService";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import { MovimientoForm, skuFormInicial } from "@/app/services/inventario/inventarioFormulariosService";
import { prepararSkuInventario } from "@/app/services/inventario/inventarioSkuService";
import inventarioService, { type StockActualItem } from "@/app/services/inventarioService";
import productosService, { type BackendProducto } from "@/app/services/productosService";
import type { SkuForm } from "@/app/types/inventarioProductosPresentacion";
import { useCallback, useMemo, useState } from "react";
import { toast } from "react-toastify";
import type { Dispatch, SetStateAction } from 'react';

interface Options {
    stockActual: StockActualItem[];
    setSaving: Dispatch<SetStateAction<boolean>>;
    activeTab: InventarioTabValue;
    stockFiltro: { sku: string; };
    bodegaVistaStock: string;
    aplicarFiltroStock: (filtro?: { sku?: string; }) => Promise<void>;
    refrescarStockResumen: (filtros?: { sku?: string; bodega?: string; }) => Promise<StockActualItem[]>;
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    puedeGestionarSku: boolean;
}

/** Caso de uso de sku; conserva las operaciones y respuestas del dominio. */
export function useInventarioSku({ stockActual, setSaving, activeTab, stockFiltro, bodegaVistaStock, aplicarFiltroStock, refrescarStockResumen, setMovimientoForm, puedeGestionarSku }: Options) {

    const [productosSku, setProductosSku] = useState<BackendProducto[]>([]);

    const [skusInactivos, setSkusInactivos] = useState<BackendProducto[]>([]);

    const repartirSkus = (lista: BackendProducto[]): void => {
        const conSku = lista.filter((producto) => Boolean(producto.sku));
        const esActivo = (producto: BackendProducto): boolean => producto.estadoProducto !== false && String(producto.estadoCatalogo || '').toUpperCase() === 'ACTIVO';
        setProductosSku(conSku.filter(esActivo));
        setSkusInactivos(conSku.filter((producto) => !esActivo(producto)));
    };

    const [skuModalOpen, setSkuModalOpen] = useState(false);

    const [skuCatalogoOpen, setSkuCatalogoOpen] = useState(false);

    const [filtroEscaner, setFiltroEscaner] = useState('');

    const [codigoEscaneadoDetalle, setCodigoEscaneadoDetalle] = useState<string | null>(null);

    const [codigosRegistrados, setCodigosRegistrados] = useState<Set<string>>(new Set());

    const [skuEditandoId, setSkuEditandoId] = useState<string | null>(null);

    const [skuForm, setSkuForm] = useState<SkuForm>(skuFormInicial);

    const resolverStockKardexSku = (sku: string, filas: StockActualItem[] = stockActual) => inventarioCalculos.resolverStockKardexSku(sku, filas);

    const skuOptions = useMemo(() => productosSku
        .filter((producto) => producto.sku)
        .sort((a, b) => String(a.sku).localeCompare(String(b.sku))), [productosSku]);

    const codigosBarrasExistentes = useMemo(() => productosSku
        .map((producto) => normalizarCodigoBarrasAlfanumerico(String(producto.codigoBarras || '')))
        .filter(Boolean), [productosSku]);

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
    }, [skuCatalogoOpen]);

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
        catch (error: any) {
            toast.error(error?.message || 'No se pudo desactivar el SKU.');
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
        catch (error: any) {
            toast.error(error?.message || 'No se pudo reactivar el SKU.');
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
            toast.success('SKU eliminado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo eliminar el SKU.');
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
            setProductosSku((prev) => prev.map((item) => eliminadosSet.has(getProductoId(item)) ? { ...item, codigoBarras: undefined } : item));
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
            setProductosSku((prev) => prev.map((item) => (getProductoId(item) === productoId ? { ...item, ...actualizado } : item)));
            setCodigosRegistrados((prev) => new Set([...prev, productoId]));
            toast.success('Codigo de barras generado.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo generar el codigo de barras.');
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
            setProductosSku((prev) => prev.map((item) => {
                const id = getProductoId(item);
                return mapa.has(id) ? { ...item, ...mapa.get(id)! } : item;
            }));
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

    const exportarCatalogoExcel = async ({ tipo, productos, }: {
        tipo?: string;
        productos: BackendProducto[];
    }): Promise<void> => {
        const productoIds = productos.map((producto) => getProductoId(producto)).filter(Boolean);
        try {
            await productosService.exportarProductosExcel({ tipo, productoIds });
            toast.success(productoIds.length > 0
                ? `${productoIds.length} producto(s) seleccionado(s) exportado(s).`
                : 'Plantilla de importacion exportada correctamente.');
        }
        catch (error: any) {
            toast.error(error?.message || 'No se pudo exportar el catalogo.');
        }
    };

    const importarCatalogoExcel = async (file: File): Promise<{
        total: number;
        insertados: number;
        errores: {
            fila: number;
            error: string;
        }[];
    }> => {
        const esJson = /\.json$/i.test(file.name) || file.type === 'application/json';
        const formatoLabel = esJson ? 'JSON' : 'Excel';
        const toastId = toast.info(`Importando archivo ${formatoLabel} (${file.name})...`, { autoClose: false });
        try {
            const result = await productosService.importarProductosExcel(file);
            if (result.insertados > 0) {
                const [nuevos, registrados] = await Promise.all([
                    productosService.listarProductosAdmin({ resumenInventario: true }),
                    productosService.listarCodigosBarrasRegistrados(),
                ]);
                repartirSkus(nuevos);
                setCodigosRegistrados(registrados);
            }
            toast.dismiss(toastId);
            if (result.errores.length > 0) {
                toast.warning(`${result.insertados} de ${result.total} productos importados desde ${formatoLabel}. ${result.errores.length} fila(s) con errores.`);
            }
            else if (result.insertados > 0) {
                toast.success(`${result.insertados} producto(s) importados correctamente desde ${formatoLabel}.`);
            }
            else {
                toast.warning('Ningún producto fue importado. Revisa el archivo.');
            }
            if (result.secuencia && result.secuencia.incrementados > 0) {
                const { codigo, contadorAnterior, contadorNuevo } = result.secuencia;
                toast.info(`Contador ${codigo}: ${contadorAnterior} → ${contadorNuevo} productos.`);
            }
            return result;
        }
        catch (error: any) {
            toast.dismiss(toastId);
            const mensaje = error?.message || 'No se pudo importar el archivo.';
            toast.error(mensaje);
            throw error instanceof Error ? error : new Error(mensaje);
        }
    };

    const refrescarCatalogoSku = async (): Promise<void> => {
        const [nuevos, registrados] = await Promise.all([
            productosService.listarProductosAdmin({ resumenInventario: true }),
            productosService.listarCodigosBarrasRegistrados(),
        ]);
        repartirSkus(nuevos);
        setCodigosRegistrados(registrados);
        toast.success('Lista de SKUs actualizada.');
    };
    return {
        productosSku,
        skusInactivos,
        repartirSkus,
        skuModalOpen,
        skuCatalogoOpen,
        setSkuCatalogoOpen,
        filtroEscaner,
        setFiltroEscaner,
        codigoEscaneadoDetalle,
        setCodigoEscaneadoDetalle,
        codigosRegistrados,
        setCodigosRegistrados,
        skuEditandoId,
        skuForm,
        setSkuForm,
        skuOptions,
        codigosBarrasExistentes,
        crearSku,
        abrirModalSkuCatalogo,
        handleCodigoEscaneado,
        abrirModalCrearSku,
        editarSkuCatalogo,
        cerrarModalSku,
        seleccionarSkuCatalogo,
        desactivarSkuCatalogo,
        reactivarSkuCatalogo,
        eliminarSkuCatalogo,
        eliminarSkusCatalogoMasivo,
        eliminarCodigoBarrasCatalogo,
        generarCodigoSkuCatalogo,
        generarCodigosMasivoSkuCatalogo,
        exportarCatalogoExcel,
        importarCatalogoExcel,
        refrescarCatalogoSku
    };
}
