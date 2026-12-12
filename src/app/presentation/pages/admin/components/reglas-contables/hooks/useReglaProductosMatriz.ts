// Productos asignables a una regla contable y su selección.
import { useEffect, useRef, useState } from 'react';
import reglasContablesService, {
  type AplicaEnRegla,
  type ProductoEnCategoria,
} from '@/app/services/reglasContablesService';

/** Identificador del producto de la matriz. */
export const pid = (p: ProductoEnCategoria): string =>
  String(p.iud || p._id || '');

/** Nombre visible del producto, con respaldo en el id. */
export const pNombre = (p: ProductoEnCategoria): string =>
  p.nombre || p.productoVentaId?.nombre || pid(p);

type Params = {
  codigo: string;
  categorias: string[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  ambito?: AplicaEnRegla;
  catalogo?: 'GENERAL' | 'VENTA';
};

/**
 * @param p Regla, categorías, selección controlada y fuente del catálogo.
 * @returns Productos cargados, estado de carga y acciones de selección.
 */
export function useReglaProductosMatriz({ codigo, categorias, selectedIds, onChange, ambito, catalogo }: Params) {
  const [productos, setProductos] = useState<ProductoEnCategoria[]>([]);
  const [loading, setLoading] = useState(false);
  const categoriasKey = categorias.slice().sort().join(',');
  const prevKey = useRef('');
  /** El catálogo general de productos puede listarse sin filtrar por categoría. */
  const permiteSinCategorias = catalogo === 'GENERAL' || (!catalogo && ambito === 'COMPRA');

  useEffect(() => {
    if (!codigo || (categorias.length === 0 && !permiteSinCategorias)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- el efecto deduplica la consulta con una referencia a la clave previa (prevKey); el reinicio de productos va atado a esa referencia, que no puede escribirse durante el render
      setProductos([]);
      prevKey.current = '';
      return;
    }
    const key = `${categoriasKey}::${ambito ?? ''}::${catalogo ?? ''}`;
    if (key === prevKey.current) return;
    prevKey.current = key;
    setLoading(true);
    reglasContablesService
      .listarProductosPorRegla(codigo, categorias, ambito, catalogo)
      .then((data) => setProductos(data))
      .catch(() => setProductos([]))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo, categoriasKey, ambito, catalogo, permiteSinCategorias]);

  const toggle = (id: string, checked: boolean): void => {
    const set = new Set(selectedIds);
    if (checked) set.add(id);
    else set.delete(id);
    onChange(Array.from(set));
  };

  const selAll = (): void => onChange(productos.map(pid).filter(Boolean));
  const clearAll = (): void => onChange([]);

  return { productos, loading, permiteSinCategorias, toggle, selAll, clearAll };
}
