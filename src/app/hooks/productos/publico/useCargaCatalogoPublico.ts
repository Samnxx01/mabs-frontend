/** Carga del catálogo público: coordina efectos y estado sin decidir precios ni publicación. */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import productosService, { type BackendCategoria } from '@/app/services/productosService';
import type { Product } from '@/types/components';

interface CargaCatalogo {
  categorias: BackendCategoria[];
  setCategorias: Dispatch<SetStateAction<BackendCategoria[]>>;
  setProductos: Dispatch<SetStateAction<Product[]>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  categoriaActivaId: string | undefined;
  setPage: Dispatch<SetStateAction<number>>;
}

/** Carga categorías y productos: solo aplica la última consulta y no repite la inicial cuando llegan las categorías. */
export function useCargaCatalogoPublico({ categorias, setCategorias, setProductos, setLoading, categoriaActivaId, setPage }: CargaCatalogo): void {
  const cargarCategorias = useCallback(() => {
    productosService.listarCategorias()
      .then((data) => setCategorias(data.filter((c) => c.estado !== false)))
      .catch(() => toast.error('No se pudieron cargar las categorías'));
  }, []);

  useEffect(() => { cargarCategorias(); }, [cargarCategorias]);
  useContenidoPublicoEnVivo('catalogo', cargarCategorias);

  /** Turno de la última consulta: la respuesta de una categoría anterior que llegue tarde se descarta. */
  const turno = useRef(0);
  const ultimaConsulta = useRef<{ categoria: string | undefined; sinCategorias: boolean } | null>(null);

  // El servidor incluye las subcategorías de la categoría padre: basta una petición.
  const cargarProductos = useCallback(async (categoriaId?: string) => {
    const propio = ++turno.current;
    setLoading(true);
    try {
      const data = await productosService.listarParaCatalogo(categoriaId, { soloDestacados: false });
      if (propio === turno.current) setProductos(data);
    } catch {
      if (propio !== turno.current) return;
      toast.error('Error cargando productos');
      setProductos([]);
    } finally {
      if (propio === turno.current) setLoading(false);
    }
  }, []);

  // `categorias` es dependencia a propósito: un aviso de catálogo las renueva y los productos se vuelven a pedir.
  useEffect(() => {
    // La llegada inicial de las categorías no cambia la consulta: no se repite.
    const repetida = Boolean(categorias.length && ultimaConsulta.current?.sinCategorias && ultimaConsulta.current.categoria === categoriaActivaId);
    ultimaConsulta.current = { categoria: categoriaActivaId, sinCategorias: !categorias.length };
    if (repetida) return;
    cargarProductos(categoriaActivaId);
    setPage(1);
  }, [categoriaActivaId, categorias, cargarProductos]);
}
