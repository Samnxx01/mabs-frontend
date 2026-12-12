import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import productosService, {
  type BackendCategoria,
  getCategoriaId,
  getCategoriaPadreId,
  resolverCategoriaDesdeQuery,
} from '@/app/services/productosService';
import type { Product as ComponentProduct } from '@/types/components';

/**
 * Categorías y productos de la vista de catálogo. Los cambios del admin (o de existencias) se releen en
 * silencio: sin esqueleto, sin volver a la primera página y conservando lo mostrado si la recarga falla.
 * @param categoriaQuery Valor de `?categoria=` en la URL.
 * @param alCambiarConsulta Se llama cuando empieza una consulta visible (otra categoría).
 * @returns Categorías, categoría activa, productos y `loading` de la consulta visible.
 */
export function useCatalogoProductos(categoriaQuery: string | null, alCambiarConsulta: () => void) {
  const [categorias, setCategorias] = useState<BackendCategoria[]>([]);
  const [productos, setProductos] = useState<ComponentProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const categoriaActivaId = useMemo(
    () => resolverCategoriaDesdeQuery(categoriaQuery, categorias),
    [categoriaQuery, categorias]
  );

  const cargarCategorias = useCallback((silencioso = false) => {
    productosService
      .listarCategorias()
      .then((data) => setCategorias(data.filter((c) => c.estado !== false)))
      .catch(() => { if (!silencioso) toast.error('No se pudieron cargar las categorías'); });
  }, []);

  useEffect(() => { cargarCategorias(); }, [cargarCategorias]);
  // El admin cambió el catálogo: al recargar las categorías cambia `cargarProductos` y se vuelven a pedir los productos.
  useContenidoPublicoEnVivo('catalogo', () => cargarCategorias(true));

  // Solo la última consulta puede pintar: al cambiar rápido de categoría las respuestas llegan en desorden.
  const consultaVigente = useRef(0);
  /** Categoría ya pintada con el árbol disponible; repetirla es una recarga en vivo. */
  const consultaPintada = useRef<string | null>(null);

  const cargarProductos = useCallback(async (categoriaId: string | undefined, silencioso: boolean) => {
    const consulta = ++consultaVigente.current;
    if (!silencioso) setLoading(true);
    try {
      const categoria = categorias.find((item) => getCategoriaId(item) === categoriaId);
      const esPadre = Boolean(categoriaId && categoria && Number(categoria.nivel) === 1);
      const ids = esPadre
        ? [
            categoriaId as string,
            ...categorias
              .filter((item) => getCategoriaPadreId(item) === categoriaId)
              .map((item) => getCategoriaId(item)),
          ]
        : [];
      const data = esPadre
        ? await productosService.listarParaCatalogoCategorias(ids)
        : await productosService.listarParaCatalogo(categoriaId, { soloDestacados: false });
      if (consulta === consultaVigente.current) setProductos(data);
    } catch {
      if (consulta !== consultaVigente.current || silencioso) return;
      toast.error('Error cargando productos');
      setProductos([]);
    } finally {
      if (consulta === consultaVigente.current) setLoading(false);
    }
  }, [categorias]);

  useEffect(() => {
    const clave = categorias.length ? String(categoriaActivaId || '') : null;
    const silencioso = clave !== null && consultaPintada.current === clave;
    consultaPintada.current = clave;
    void cargarProductos(categoriaActivaId, silencioso);
    if (!silencioso) alCambiarConsulta();
    // `alCambiarConsulta` no cuenta: solo interesa cuando cambia la consulta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoriaActivaId, cargarProductos]);

  return { categorias, categoriaActivaId, productos, loading };
}
