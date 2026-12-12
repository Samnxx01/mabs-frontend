// Estado de la pestaña de stock: filtro por proveedor, paginación en cliente e histórico de valor.
import { useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import type { InventarioMovimiento, StockActualItem } from '@/app/services/inventarioService';
import {
  STOCK_PAGE_SIZE,
  TODOS_PROVEEDORES,
  filtrarStockPorProveedor,
  proveedoresDelStock,
} from '@/app/services/inventario/stockPorProveedor';
import { buildHistoricoValor } from '@/app/presentation/pages/admin/inventario/inventarioHistoricoValorUtils';

/**
 * @param stockActual Stock completo cargado (llega sin límite desde el backend).
 * @param kardex Movimientos usados para el histórico de valor.
 * @param sku SKU consultado en el filtro.
 */
export function useInventarioStockTab(stockActual: StockActualItem[], kardex: InventarioMovimiento[], sku: string) {
  const [historicoModalOpen, setHistoricoModalOpen] = useState(false);
  const [paginaStock, setPaginaStock] = useState(1);
  const [filtroProveedor, setFiltroProveedor] = useState<string>(TODOS_PROVEEDORES);
  const skuConsultado = sku.trim().toUpperCase();

  // `stockActual` llega sin límite desde el backend (`stockActualCombinadoEnriquecido`),
  // así que pintar el array completo generaba tablas de miles de celdas en cada render.
  // Los totales del encabezado los sigue calculando el padre sobre el array íntegro.
  // El backend ya devuelve una fila por SKU + bodega + proveedor, así que el filtro es un
  // subconjunto exacto de lo cargado: se resuelve en cliente, sin ida y vuelta al servidor.
  const proveedoresDisponibles = useMemo(() => proveedoresDelStock(stockActual), [stockActual]);

  const stockFiltrado = useMemo(
    () => filtrarStockPorProveedor(stockActual, filtroProveedor),
    [stockActual, filtroProveedor],
  );

  const totalPaginasStock = Math.max(1, Math.ceil(stockFiltrado.length / STOCK_PAGE_SIZE));
  const paginaStockActual = Math.min(paginaStock, totalPaginasStock);
  const stockVisible = useMemo(
    () => stockFiltrado.slice((paginaStockActual - 1) * STOCK_PAGE_SIZE, paginaStockActual * STOCK_PAGE_SIZE),
    [stockFiltrado, paginaStockActual],
  );

  // Al cambiar el stock o el filtro de proveedor se vuelve a la primera página.
  useAjustarAlCambiar([stockActual, filtroProveedor], () => setPaginaStock(1));

  const historicoValor = useMemo(
    () => buildHistoricoValor(stockActual, kardex, skuConsultado),
    [stockActual, kardex, skuConsultado],
  );

  const abrirHistoricoValor = (): void => {
    if (!skuConsultado) return;
    setHistoricoModalOpen(true);
  };

  return {
    historicoModalOpen,
    setHistoricoModalOpen,
    filtroProveedor,
    setFiltroProveedor,
    setPaginaStock,
    skuConsultado,
    proveedoresDisponibles,
    stockFiltrado,
    totalPaginasStock,
    paginaStockActual,
    stockVisible,
    historicoValor,
    abrirHistoricoValor,
  };
}
