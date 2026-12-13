/** @module Cargas de la pantalla de Inventario: la inicial, la de cada pestaña y la recarga por eventos. */
import { useEffect, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import type { InventarioTabValue } from "@/app/config/inventarioModulosCatalog";
import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";
import { resolverMotivoPorTipo } from "@/app/services/inventario/inventarioFormulariosService";
import { filtrarTiposMovimientoKardexEntrada, idTipoMovimiento, resolverTipoMovimientoKardexEntradaPorDefecto } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import inventarioService from "@/app/services/inventarioService";
import productosService from "@/app/services/productosService";
import type { useAjustesPantalla } from "./useAjustesPantalla";
import type { useBodegasPantalla } from "./useBodegasPantalla";
import type { CatalogoSkuPantalla } from "./useCatalogoSkuPantalla";
import type { ComprasPantalla } from "./useComprasPantalla";
import type { ComprobantesEntradaPantalla } from "./useComprobantesEntradaPantalla";
import type { useConfigKardexPantalla } from "./useConfigKardexPantalla";
import type { useMovimientoFormularioPantalla } from "./useMovimientoFormularioPantalla";
import type { StockKardexPantalla } from "./useStockKardexPantalla";
import type { useTiposMovimientoPantalla } from "./useTiposMovimientoPantalla";
import type { useTiposProductoPantalla } from "./useTiposProductoPantalla";
import type { useUnidadesMedidaPantalla } from "./useUnidadesMedidaPantalla";

interface CargaInventarioOpciones {
    activeTab: InventarioTabValue;
    loading: boolean;
    setLoading: Dispatch<SetStateAction<boolean>>;
    existencias: StockKardexPantalla;
    movimiento: ReturnType<typeof useMovimientoFormularioPantalla>;
    comprobantes: ComprobantesEntradaPantalla;
    compras: ComprasPantalla;
    ajustes: ReturnType<typeof useAjustesPantalla>;
    bodegas: ReturnType<typeof useBodegasPantalla>;
    configuracion: ReturnType<typeof useConfigKardexPantalla>;
    catalogo: CatalogoSkuPantalla;
    tiposMovimiento: ReturnType<typeof useTiposMovimientoPantalla>;
    unidades: ReturnType<typeof useUnidadesMedidaPantalla>;
    tiposProducto: ReturnType<typeof useTiposProductoPantalla>;
}

/**
 * `loadData` pide en paralelo lo comun de todas las pestañas (cada lectura con tope de 15 s y valor de reserva);
 * proveedores, ordenes y comprobantes se piden al entrar en las pestañas que los usan. Un evento de inventario
 * recarga solo lo que su alcance indica.
 *
 * La recarga por evento es `silenciosa`: no activa `loading`, porque la precarga desmonta la pagina y con ella los
 * modales abiertos y lo digitado. Como los efectos de pestaña no se repiten, pide ella las listas de la pestaña activa.
 */
export function useCargaInventarioPantalla({ activeTab, loading, setLoading, existencias, movimiento, comprobantes, compras, ajustes, bodegas, configuracion, catalogo, tiposMovimiento, unidades, tiposProducto }: CargaInventarioOpciones) {
    const { stockFiltro, setStockActual, aplicarFiltroStock } = existencias;
    const { setMovimientoForm, aplicarMotivosDesdeCausales } = movimiento;
    const { setComprobantesEntradaMov } = comprobantes;
    const { setProveedoresCompra, setOrdenesCompra, refreshOrdenesCompra } = compras;
    const { ajusteFiltro, setAjustes, cargarAjustes, refreshAjustes } = ajustes;
    const { setBodegas } = bodegas;
    const { setConfig } = configuracion;
    const { repartirSkus, skuForm, setSkuForm } = catalogo;
    const { setTiposMovimiento } = tiposMovimiento;
    const { setUnidadesMedida, setTiposUnidadMedida } = unidades;
    const { setTiposProducto } = tiposProducto;
    const loadData = async ({ silenciosa = false }: { silenciosa?: boolean } = {}): Promise<void> => {
        const pideCompras = silenciosa && (activeTab === 'orden-compras' || activeTab === 'movimientos');
        const pideComprobantes = silenciosa && activeTab === 'movimientos';
        const cargarDato = async <T,>(nombre: string, request: Promise<T>, fallback: T): Promise<T> => {
            let timeoutId: ReturnType<typeof setTimeout> | undefined;
            try {
                const timeout = new Promise<T>((_resolve, reject) => {
                    timeoutId = setTimeout(() => reject(new Error(`Timeout cargando ${nombre} despues de 15000 ms`)), 15000);
                });
                return await Promise.race([request, timeout]);
            }
            catch {
                return fallback;
            }
            finally {
                if (timeoutId)
                    clearTimeout(timeoutId);
            }
        };
        try {
            if (!silenciosa)
                setLoading(true);
            const [configResp, bodegasResp, stockResp, ajustesResp, productosResp, tiposResp, unidadesResp, tiposUnidadResp, proveedoresResp, ordenesResp, causalesResp, comprobantesEntradaResp, tiposProductoResp] = await Promise.all([
                cargarDato('config', inventarioService.obtenerConfig(), null),
                cargarDato('bodegas', inventarioService.listarBodegas(), []),
                cargarDato('stock', inventarioService.stockActual(), []),
                cargarDato('ajustes', cargarAjustes(ajusteFiltro), []),
                cargarDato('productos', productosService.listarProductosAdmin({ resumenInventario: true }), []),
                cargarDato('tipos-movimiento', inventarioService.listarTiposMovimientoAdmin(), []),
                cargarDato('unidades-medida', inventarioService.listarUnidadesMedidaAdmin(), []),
                cargarDato('tipos-unidad-medida', inventarioService.listarTiposUnidadMedida(), []),
                pideCompras ? cargarDato('proveedores', inventarioService.listarProveedoresCompra(), null) : Promise.resolve(null),
                pideCompras ? cargarDato('ordenes-compra', inventarioService.listarOrdenesCompraCompletas(), null) : Promise.resolve(null),
                cargarDato('causales-ajuste', inventarioService.listarCausalesAjuste(), []),
                pideComprobantes ? cargarDato('comprobantes-entrada', inventarioService.listarComprobantesEntradaMovimientos(), null) : Promise.resolve(null),
                cargarDato('tipos-producto', productosService.listarTiposProducto(), []),
            ]);
            setConfig(configResp);
            setBodegas(bodegasResp);
            setStockActual(stockResp);
            setAjustes(ajustesResp);
            repartirSkus(productosResp);
            setTiposMovimiento(tiposResp);
            setTiposProducto(tiposProductoResp);
            setUnidadesMedida(unidadesResp);
            setTiposUnidadMedida(tiposUnidadResp);
            // En la recarga silenciosa, lo que no se pidio (o fallo) conserva lo que ya estaba en pantalla.
            if (proveedoresResp || !silenciosa)
                setProveedoresCompra(proveedoresResp || []);
            if (ordenesResp || !silenciosa)
                setOrdenesCompra(ordenesResp || []);
            aplicarMotivosDesdeCausales(causalesResp || []);
            if (comprobantesEntradaResp || !silenciosa)
                setComprobantesEntradaMov(comprobantesEntradaResp || []);
            setMovimientoForm((prev) => {
                const kardexEntrada = filtrarTiposMovimientoKardexEntrada(tiposResp);
                const seleccionValida = kardexEntrada.some((tipo) => idTipoMovimiento(tipo) === String(prev.tipoMovimientoConfigId || '').trim());
                const porDefecto = resolverTipoMovimientoKardexEntradaPorDefecto(tiposResp);
                const tipoMovimientoConfigId = seleccionValida
                    ? prev.tipoMovimientoConfigId
                    : porDefecto
                        ? idTipoMovimiento(porDefecto)
                        : '';
                const motivo = resolverMotivoPorTipo(causalesResp || [], tipoMovimientoConfigId);
                if (tipoMovimientoConfigId === prev.tipoMovimientoConfigId && motivo === prev.motivo)
                    return prev;
                return {
                    ...prev,
                    tipo: 'ENTRADA',
                    tipoMovimientoConfigId,
                    motivo,
                    motivoPersonalizado: '',
                };
            });
            if (!unidadesResp.some((unidad) => unidad.estado && unidad.codigo === skuForm.unidadMedida)) {
                const firstUnidad = unidadesResp.find((unidad) => unidad.estado);
                if (firstUnidad) {
                    setSkuForm((prev) => ({ ...prev, unidadMedida: firstUnidad.codigo }));
                }
            }
        }
        catch (error) {
            console.error('Error cargando inventario:', error);
            toast.error('No se pudo cargar el módulo de inventario.');
        }
        finally {
            if (!silenciosa)
                setLoading(false);
        }
    };
    useEffect(() => {
        void loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Carga inicial única al montar; loadData se recrea en cada render y no debe repetir la petición.
    }, []);
    useEffect(() => {
        if (activeTab !== 'orden-compras' || loading)
            return;
        let cancelled = false;
        const run = async (): Promise<void> => {
            try {
                const [proveedoresResp, ordenesResp] = await Promise.all([
                    inventarioService.listarProveedoresCompra(),
                    inventarioService.listarOrdenesCompraCompletas(),
                ]);
                if (cancelled)
                    return;
                setProveedoresCompra(proveedoresResp);
                setOrdenesCompra(ordenesResp);
            }
            catch (error) {
                if (cancelled)
                    return;
                console.error('Error cargando catalogo de compras:', error);
                toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar proveedores y ordenes de compra.');
            }
        };
        void run();
        return () => {
            cancelled = true;
        };
    }, [activeTab, loading, setProveedoresCompra, setOrdenesCompra]);
    useEffect(() => {
        if (activeTab !== 'movimientos' || loading)
            return;
        let cancelled = false;
        void Promise.all([
            inventarioService.listarProveedoresCompra(),
            inventarioService.listarOrdenesCompraCompletas(),
            inventarioService.listarComprobantesEntradaMovimientos(),
        ]).then(([proveedores, ordenes, comprobantes]) => {
            if (cancelled)
                return;
            setProveedoresCompra(proveedores);
            setOrdenesCompra(ordenes);
            setComprobantesEntradaMov(comprobantes);
        }).catch((error) => {
            if (!cancelled)
                console.error('Error cargando datos de movimientos:', error);
        });
        return () => { cancelled = true; };
    }, [activeTab, loading, setProveedoresCompra, setOrdenesCompra, setComprobantesEntradaMov]);
    useInventarioRealtime(async (evento) => {
        const scopes = new Set(evento.scopes || []);
        if (scopes.has('configuracion') || scopes.has('catalogos') || scopes.has('devoluciones')) {
            await loadData({ silenciosa: true });
            return;
        }
        const tareas: Promise<unknown>[] = [];
        if (scopes.has('proveedores'))
            tareas.push(inventarioService.listarProveedoresCompra().then(setProveedoresCompra));
        const refrescaCompras = scopes.has('compras');
        if (refrescaCompras)
            tareas.push(refreshOrdenesCompra());
        else if (scopes.has('stock') || scopes.has('movimientos'))
            tareas.push(aplicarFiltroStock({ sku: stockFiltro.sku }));
        if (scopes.has('ajustes'))
            tareas.push(refreshAjustes());
        if (scopes.has('bodegas'))
            tareas.push(inventarioService.listarBodegas().then(setBodegas));
        if (scopes.has('comprobantes'))
            tareas.push(inventarioService.listarComprobantesEntradaMovimientos().then(setComprobantesEntradaMov));
        await Promise.all(tareas);
    });
    return { loadData };
}
