/** Carga del catálogo público: coordina efectos y estado sin decidir precios ni publicación. */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import productosService, { type BackendCategoria } from '@/app/services/productosService';
import { categoriasDeConsulta } from '@/app/services/catalogoProductosVista';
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
  const ultimaConsulta = useRef<{ clave: string; sinCategorias: boolean } | null>(null);

  const cargarProductos = useCallback(async (categoriaId?: string) => {
    const propio = ++turno.current;
    setLoading(true);
    try {
      const ids = categoriasDeConsulta(categorias, categoriaId);
      const data = ids.length
        ? await productosService.listarParaCatalogoCategorias(ids)
        : await productosService.listarParaCatalogo(categoriaId, { soloDestacados: false });
      if (propio === turno.current) setProductos(data);
    } catch {
      if (propio !== turno.current) return;
      toast.error('Error cargando productos');
      setProductos([]);
    } finally {
      if (propio === turno.current) setLoading(false);
    }
  }, [categorias]);

  useEffect(() => {
    const ids = categoriasDeConsulta(categorias, categoriaActivaId);
    const clave = JSON.stringify(ids.length ? ids : [categoriaActivaId ?? null]);
    // La llegada inicial de las categorías no siempre cambia la consulta: si es la misma, no se repite.
    const repetida = Boolean(categorias.length && ultimaConsulta.current?.sinCategorias && ultimaConsulta.current.clave === clave);
    ultimaConsulta.current = { clave, sinCategorias: !categorias.length };
    if (repetida) return;
    cargarProductos(categoriaActivaId);
    setPage(1);
  }, [categoriaActivaId, cargarProductos]);
}
