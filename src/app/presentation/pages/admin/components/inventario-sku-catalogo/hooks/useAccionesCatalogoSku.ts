import { TIPO_TODOS } from '../../hooks/inventarioSkuCatalogoModalTipos';
import type { InventarioSkuCatalogoModalEstado } from '@/app/presentation/pages/admin/components/hooks/useInventarioSkuCatalogoModal';
import type { InventarioSkuCatalogoModalProps } from '@/app/presentation/pages/admin/components/hooks/inventarioSkuCatalogoModalTipos';

type Params = Pick<InventarioSkuCatalogoModalEstado, 'isScanRef' | 'filtro' | 'setFiltro' | 'productosFiltrados' | 'setScannerActivo' | 'setTipoFiltro' | 'setEstadoFiltro' | 'setSeleccionados' | 'setRefrescando' | 'refocarInputFiltro'>
  & Pick<InventarioSkuCatalogoModalProps, 'onSelectSku' | 'onRefresh'>;

/** Acciones propias del visualizador de SKU: lector de códigos, filtros y recarga. */
export function useAccionesCatalogoSku({ isScanRef, filtro, setFiltro, productosFiltrados, setScannerActivo, setTipoFiltro, setEstadoFiltro, setSeleccionados, setRefrescando, refocarInputFiltro, onSelectSku, onRefresh }: Params) {
  /** Enter selecciona: con pistola, el código exacto o el primer resultado; escribiendo, solo si hay uno. */
  const alPulsarTecla = (event: { key: string }): void => {
    if (event.key !== 'Enter') return;
    const query = filtro.trim().toUpperCase();
    if (isScanRef.current && query) {
      // Pistola: match exacto por código de barras primero, luego primer resultado
      const exacto = productosFiltrados.find(
        (p) => String(p.codigoBarras || '').toUpperCase() === query,
      );
      const target = exacto ?? (productosFiltrados.length >= 1 ? productosFiltrados[0] : null);
      if (target) {
        onSelectSku(target);
        setFiltro('');
        setScannerActivo(false);
        isScanRef.current = false;
      }
      return;
    }
    if (productosFiltrados.length !== 1) return;
    onSelectSku(productosFiltrados[0]);
    setFiltro('');
  };

  /** Cambiar el tipo descarta la selección. */
  const cambiarTipo = (value: string): void => {
    setTipoFiltro(value);
    setSeleccionados(new Set());
  };

  /** Cambiar el estado reinicia el tipo y la selección. */
  const cambiarEstado = (value: string): void => {
    setEstadoFiltro(value as 'ACTIVOS' | 'INACTIVOS' | 'TODOS');
    setTipoFiltro(TIPO_TODOS);
    setSeleccionados(new Set());
  };

  /** Recarga la lista desde la base de datos y devuelve el foco al buscador. */
  const actualizar = async (): Promise<void> => {
    if (!onRefresh) return;
    setRefrescando(true);
    try { await onRefresh(); } finally { setRefrescando(false); refocarInputFiltro(); }
  };

  return { alPulsarTecla, cambiarTipo, cambiarEstado, actualizar };
}
