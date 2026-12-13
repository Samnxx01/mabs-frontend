// Productos asignables a una regla contable y su selección.
import { useEffect, useRef, useState } from 'react';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';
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

  /** Consulta vigente: vacía cuando no hay nada que pedir. */
  const claveConsulta = !codigo || (categorias.length === 0 && !permiteSinCategorias)
    ? ''
    : `${categoriasKey}::${ambito ?? ''}::${catalogo ?? ''}`;

  // Sin consulta posible se vacía la lista; una consulta nueva marca la carga (durante el render, sin cascada).
  useAjustarAlCambiar([codigo, categoriasKey, ambito, catalogo, permiteSinCategorias], () => {
    if (!claveConsulta) setProductos([]);
  }, { incluirMontaje: true });
  useAjustarAlCambiar([claveConsulta], () => {
    if (claveConsulta) setLoading(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!claveConsulta) {
      prevKey.current = '';
      return;
    }
    if (claveConsulta === prevKey.current) return;
    prevKey.current = claveConsulta;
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
