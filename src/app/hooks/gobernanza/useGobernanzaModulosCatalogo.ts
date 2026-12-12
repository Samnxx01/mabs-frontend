import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Building2 } from 'lucide-react';
import { fetchGobernanzaModulosCatalogo } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import type {
  GobernanzaModuloCatalogoItemApi,
  GobernanzaModuloFiltrosVistaApi,
} from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import {
  getGobernanzaModuloCatalogoLocal,
  gobernanzaModulosParaGridConfig,
  type GobernanzaModuloCatalogo,
} from '@/app/config/gobernanza/support/gobernanzaModulosCatalog';

export type GobernanzaModuloGridItem = {
  slug: string;
  moduloId?: string | null;
  rutaId?: string | null;
  title: string;
  description: string;
  path: string;
  pathSegment: string;
  icon: GobernanzaModuloCatalogo['icon'];
  section: GobernanzaModuloCatalogo['section'];
  disponible: boolean;
  accionesDisponibles: number;
  registradoEnBd?: boolean;
  menuPath?: string;
  filtrosVista?: GobernanzaModuloFiltrosVistaApi;
};

function gridDesdeApi(modulos: GobernanzaModuloCatalogoItemApi[]): GobernanzaModuloGridItem[] {
  return modulos
    .filter((m) => m.slug)
    .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
    .map((m) => {
      const local = getGobernanzaModuloCatalogoLocal(m.slug);
      const moduloId = m.id ?? (m as { iud?: string | null }).iud ?? null;
      const registradoEnBd = Boolean(m.registradoEnBd ?? moduloId);
      return {
        slug: m.slug,
        moduloId,
        rutaId: m.rutaId ?? null,
        title: m.label,
        description: m.description,
        path: m.menuPath || m.frontPath || m.rutaPath || `/admin/parametros-gobernanza/${m.frontPathSegment}`,
        menuPath: m.menuPath || m.frontPath || m.rutaPath || undefined,
        filtrosVista: m.filtrosVista ?? {
          tenantSuperAdminIds: [],
          tenantGlobalIds: [],
          usuarioIds: [],
        },
        pathSegment: m.frontPathSegment,
        icon: local?.icon ?? Building2,
        section: m.section,
        disponible: m.disponible !== false,
        accionesDisponibles: m.accionesDisponibles ?? 0,
        registradoEnBd,
      };
    });
}

/**
 * Catálogo dinámico para ConfigGobernanza (misma idea que useInventarioTarjetasDinamicas).
 */
export function useGobernanzaModulosCatalogo() {
  const activo = useRef(false);
  const solicitud = useRef(0);
  useEffect(() => {
    activo.current = true;
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- los refs son contadores/banderas de vigencia (no nodos del DOM): la limpieza debe invalidar el valor ACTUAL
      activo.current = false; ++solicitud.current;
    };
  }, []);
  const [modulosApi, setModulosApi] = useState<GobernanzaModuloCatalogoItemApi[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Pide el catálogo; los `setState` ocurren solo después del `await` (no es síncrono dentro de un efecto). */
  const cargarCatalogo = useCallback((): Promise<void> => {
    if (!activo.current) return Promise.resolve();
    const token = ++solicitud.current;
    const vigente = () => activo.current && token === solicitud.current;
    return fetchGobernanzaModulosCatalogo()
      .then((res) => {
        if (!vigente()) return;
        setModulosApi(Array.isArray(res.modulos) ? res.modulos : []);
      })
      .catch((err: unknown) => {
        if (!vigente()) return;
        setModulosApi(null);
        setError(err instanceof Error ? err.message : 'Error al cargar módulos');
      })
      .finally(() => {
        if (vigente()) setLoading(false);
      });
  }, []);

  /** Recarga manual: muestra el indicador de carga y limpia el error antes de pedir de nuevo. */
  const refresh = useCallback(async () => {
    if (!activo.current) return;
    setLoading(true);
    setError(null);
    await cargarCatalogo();
  }, [cargarCatalogo]);

  // La carga inicial no reinicia loading/error: ya nacen en true/null.
  useEffect(() => {
    void cargarCatalogo();
  }, [cargarCatalogo]);

  const grid = useMemo((): GobernanzaModuloGridItem[] => {
    if (modulosApi?.length) return gridDesdeApi(modulosApi);
    return gobernanzaModulosParaGridConfig().map((m) => ({
      ...m,
      disponible: true,
      accionesDisponibles: 0,
    }));
  }, [modulosApi]);

  const modulosDesdeApi = Boolean(
    modulosApi?.some((m) => Boolean(m.registradoEnBd ?? m.id)),
  );

  return {
    grid,
    modulosDesdeApi,
    loading,
    error,
    refresh,
  };
}
