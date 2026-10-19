import type { EndpointASincronizar } from '@/app/services/vinculacionesAutomaticasService';

interface Manifiesto {
  version: number;
  componentes: Record<string, Array<{ method: string; path: string }>>;
}

let manifiesto: Promise<Manifiesto | null> | null = null;

/**
 * Manifiesto estático de endpoints por página (lo genera solo `scripts/vite-plugin-manifiesto-endpoints.mjs`).
 * Se carga bajo demanda: solo el rol DIOS lo necesita, así el resto de usuarios no descarga ese JSON.
 */
const cargarManifiesto = (): Promise<Manifiesto | null> => {
  if (!manifiesto) {
    manifiesto = import('@/app/generated/endpointsPorVista.json')
      .then((modulo) => (modulo.default ?? modulo) as unknown as Manifiesto)
      .catch(() => null);
  }
  return manifiesto;
};

/** Endpoints que el código de una página (y sus modales, aunque no estén abiertos) consume; `[]` si no hay manifiesto. */
export const obtenerEndpointsEstaticos = async (componente: string | null): Promise<EndpointASincronizar[]> => {
  if (!componente) return [];
  const datos = await cargarManifiesto();
  return (datos?.componentes?.[componente] ?? []).map((e) => ({ method: e.method, path: e.path, origen: 'estatico' as const }));
};
