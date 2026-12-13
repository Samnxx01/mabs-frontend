/** @module Existencias y kardex de la pantalla de Inventario: filtro, consulta, refrescos y paginacion. */
import { useCallback, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useListadoPaginado } from "@/app/hooks/useListadoPaginado";
import * as inventarioCalculos from "@/app/services/inventario/inventarioCalculosService";
import inventarioService, { type InventarioMovimiento, type InventarioSaldo, type StockActualItem } from "@/app/services/inventarioService";

/** Filas de kardex en memoria; `senal` y `activo` de la tabla paginada dependen de ellas. */
export function useStockKardexPantalla() {
    const [stockActual, setStockActual] = useState<StockActualItem[]>([]);
    const [kardex, setKardexFilas] = useState<InventarioMovimiento[]>([]);
    const [kardexFiltro, setKardexFiltro] = useState<{ sku?: string; bodega?: string }>({});
    /** Guarda las filas del kardex junto con el filtro con el que se pidieron (lo necesita la tabla paginada). */
    const setKardex = (filas: InventarioMovimiento[] | ((previas: InventarioMovimiento[]) => InventarioMovimiento[]), filtro: { sku?: string; bodega?: string } = {}): void => {
        setKardexFilas(filas);
        // Una actualización parcial (función) no cambia el filtro con el que se consultó.
        if (typeof filas !== 'function') setKardexFiltro(filtro);
    };
    // Tabla del kardex paginada en el servidor; se vuelve a pedir cuando se refresca el kardex, sin cambiar de página.
    const paginacionKardex = useListadoPaginado<InventarioMovimiento>(
        (page, limit) => inventarioService.listarKardexPaginado({ ...kardexFiltro, page, limit }),
        { clave: `${kardexFiltro.sku ?? ''}|${kardexFiltro.bodega ?? ''}`, senal: kardex, activo: kardex.length > 0, alFallar: (error) => console.error('Error paginando kardex:', error) },
    );
    const [stockConsulta, setStockConsulta] = useState<InventarioSaldo | null>(null);
    const [stockFiltro, setStockFiltro] = useState({ sku: '' });
    const [bodegaVistaStock, setBodegaVistaStock] = useState('');
    const resolverStockKardexSku = (sku: string, filas: StockActualItem[] = stockActual) => inventarioCalculos.resolverStockKardexSku(sku, filas);
    const refrescarStockResumen = async (filtros?: {
        sku?: string;
        bodega?: string;
    }): Promise<StockActualItem[]> => {
        const stock = await inventarioService.stockActual({
            sku: filtros?.sku?.trim() || undefined,
            bodega: filtros?.bodega?.trim() || undefined,
        });
        setStockActual(stock);
        return stock;
    };
    const refreshStockYKardex = async (): Promise<void> => {
        const [stock, kardexActualizado] = await Promise.all([
            inventarioService.stockActual(),
            inventarioService.listarKardex({ limit: 50 }),
        ]);
        setStockActual(stock);
        setKardex(kardexActualizado);
    };
    /** Número del último filtro pedido: la respuesta de uno anterior que llegue tarde se descarta. */
    const turnoFiltro = useRef(0);
    /** `filtro.bodega` la pasa quien acaba de elegirla: el estado todavía tiene la anterior. */
    const aplicarFiltroStock = async (filtro?: {
        sku?: string;
        bodega?: string;
    }): Promise<void> => {
        const sku = (filtro?.sku ?? stockFiltro.sku).trim();
        const bodega = (filtro?.bodega ?? bodegaVistaStock).trim();
        const miTurno = ++turnoFiltro.current;
        try {
            const [stockFiltrado, kardexData] = await Promise.all([
                inventarioService.stockActual({
                    bodega: bodega || undefined,
                    sku: sku || undefined,
                }),
                inventarioService.listarKardex({
                    sku: sku || undefined,
                    bodega: bodega || undefined,
                    limit: 100,
                }),
            ]);
            if (miTurno !== turnoFiltro.current) return;
            setStockActual(stockFiltrado);
            setStockConsulta(sku ? inventarioCalculos.buildResumenStockConsulta(stockFiltrado, stockFiltro, bodega) : null);
            setKardex(kardexData, { sku: sku || undefined, bodega: bodega || undefined });
        }
        catch (error) {
            if (miTurno !== turnoFiltro.current) return;
            console.error('Error consultando stock:', error);
            toast.error('No se pudo consultar el stock.');
        }
    };
    const consultarStock = async (): Promise<void> => {
        await aplicarFiltroStock({ sku: stockFiltro.sku.trim() });
    };
    const handleBodegaVistaStockChange = (bodega: string): void => {
        setBodegaVistaStock(bodega);
        void aplicarFiltroStock({ sku: stockFiltro.sku, bodega });
    };
    const handleStockSkuChange = useCallback((sku: string): void => {
        setStockFiltro((prev) => (prev.sku === sku ? prev : { ...prev, sku }));
    }, []);
    return {
        stockActual,
        setStockActual,
        kardex,
        setKardex,
        paginacionKardex,
        stockConsulta,
        stockFiltro,
        bodegaVistaStock,
        resolverStockKardexSku,
        refrescarStockResumen,
        refreshStockYKardex,
        aplicarFiltroStock,
        consultarStock,
        handleBodegaVistaStockChange,
        handleStockSkuChange,
    };
}

/** Estado y recargas de existencias que usan los demas hooks de la pantalla. */
export type StockKardexPantalla = ReturnType<typeof useStockKardexPantalla>;
