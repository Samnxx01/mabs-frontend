import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";

import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { ProductRow, mapProduct, stockKardexPorSku, tiposPersistidosUnicos } from "@/app/services/admin/gestionProductosDatosService";

import inventarioService, { type InventarioUnidadMedida, type MonedaCopOption } from "@/app/services/inventarioService";

import productosService, { type BackendCategoria, type BackendTipoProducto } from "@/app/services/productosService";
import reglasContablesService, { type ReglaContable } from "@/app/services/reglasContablesService";
import reglasVentasService, { type ReglaVenta } from "@/app/services/reglasVentasService";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
const errorMessage = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
export function useProductosDatos() {

    const realtimeConnected = useRealtimeConnectionStatus();

    const [loading, setLoading] = useState(true);

    const [productos, setProductos] = useState<ProductRow[]>([]);

    const [productosCatalogo, setProductosCatalogo] = useState<ProductRow[]>([]);

    const [categorias, setCategorias] = useState<BackendCategoria[]>([]);

    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);

    const [unidadesMedida, setUnidadesMedida] = useState<InventarioUnidadMedida[]>([]);

    const [reglasContables, setReglasContables] = useState<ReglaContable[]>([]);

    const [reglasVentas, setReglasVentas] = useState<ReglaVenta[]>([]);

    const [monedasCop, setMonedasCop] = useState<MonedaCopOption[]>([]);

    const [stockKardex, setStockKardex] = useState<Record<string, number>>({});

    const activa = useRef(false);
    const turnoCarga = useRef(0);
    const turnoStock = useRef(0);
    useEffect(() => {
        activa.current = true;
        return () => { activa.current = false; turnoCarga.current++; turnoStock.current++; };
    }, []);

    const loadData = async (): Promise<boolean> => {
        if (!activa.current) return false;
        const turno = ++turnoCarga.current;
        const stockTurno = ++turnoStock.current;
        const vigente = () => activa.current && turno === turnoCarga.current;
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
            if (!vigente()) return false;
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
            if (stockTurno === turnoStock.current) setStockKardex(stockKardexPorSku(stockActualResp));
            return true;
        }
        catch (error) {
            if (!vigente()) return false;
            toast.error(errorMessage(error, 'No se pudieron cargar los productos.'));
            return false;
        }
        finally {
            if (vigente()) setLoading(false);
        }
    };

    useInventarioRealtime(async (evento) => {
        const scopes = new Set(evento.scopes || []);
        if (!scopes.has('catalogos') && !scopes.has('configuracion') && !scopes.has('compras')
            && (scopes.has('stock') || scopes.has('movimientos'))) {
            const turno = ++turnoStock.current;
            try {
                const rows = await inventarioService.stockActual();
                if (activa.current && turno === turnoStock.current) setStockKardex(stockKardexPorSku(rows));
            } catch (error) {
                if (activa.current && turno === turnoStock.current) toast.error(errorMessage(error, 'No se pudieron cargar los productos.'));
            }
            return;
        }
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

    const obtenerStockKardexSku = (sku: string): number => stockKardex[String(sku || '').trim().toUpperCase()] || 0;

    /** Las reglas de venta se eligen y parametrizan por producto, no por asignacion masiva del catalogo. */
    const productosConSku = useMemo(() => productosCatalogo
        .filter((producto) => producto.sku.trim() && obtenerStockKardexSku(producto.sku) > 0)
        .sort((a, b) => a.nombre.localeCompare(b.nombre)), [productosCatalogo, stockKardex]);

    const monedasCatalogoActivas = useMemo(() => monedasCop.filter((moneda) => moneda.estadoMoneda !== false), [monedasCop]);
    return {
        realtimeConnected,
        loading,
        setLoading,
        productos,
        setProductos,
        productosCatalogo,
        setProductosCatalogo,
        categorias,
        setCategorias,
        tiposProducto,
        setTiposProducto,
        unidadesMedida,
        setUnidadesMedida,
        reglasContables,
        setReglasContables,
        reglasVentas,
        setReglasVentas,
        monedasCop,
        setMonedasCop,
        stockKardex,
        setStockKardex,
        loadData,
        obtenerStockKardexSku,
        productosConSku,
        monedasCatalogoActivas,
    };
}
export type ProductosDatos = ReturnType<typeof useProductosDatos>;
