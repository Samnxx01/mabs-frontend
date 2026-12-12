import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteCatalog, type RouteCatalogItem } from '@/app/services/routeService';
import { buscarRutaEnCatalogo } from '@/app/services/admin/rutaDinamicaUtil';

/**
 * Carga la metadata de la ruta actual (o la indicada) desde el catálogo de rutas.
 * @returns Ruta encontrada, path del navegador y estado de carga.
 */
export function useRutaDinamica(routePath: string) {
  const location = useLocation();
  const [catalogRoute, setCatalogRoute] = useState<RouteCatalogItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadRoute = async (): Promise<void> => {
      try {
        setLoading(true);
        const catalog = await getRouteCatalog();
        if (!active) return;
        setCatalogRoute(buscarRutaEnCatalogo(catalog, routePath || location.pathname));
      } catch (error) {
        console.error('Error cargando metadata de la ruta dinámica:', error);
        if (!active) return;
        setCatalogRoute(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadRoute();
    return () => {
      active = false;
    };
  }, [location.pathname, routePath]);

  return { catalogRoute, loading, pathname: location.pathname };
}
