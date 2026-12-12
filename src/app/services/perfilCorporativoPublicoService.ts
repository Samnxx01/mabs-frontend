import { apiFetch } from '@/app/services/api';
import { CONTENIDO_PUBLICO_EVENT } from '@/app/realtime/contenidoPublicoRealtime';

/** Evento local que se emite cuando el perfil corporativo cambió y la caché fue descartada. */
export const PERFIL_CORPORATIVO_UPDATED_EVENT = 'mabs-perfil-corporativo-updated';

const RECURSO_PERFIL = 'perfil-corporativo';
// Red de seguridad: el servidor avisa por socket cuando cambia, el TTL solo cubre avisos perdidos.
const CACHE_TTL_MS = 10 * 60_000;

// any intencional: lo consumen hooks de footer, contacto y sobre-nosotros con su propio tipo PerfilData.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PerfilPublicoResponse = { ok?: boolean; perfil?: any } | null;

let cache: { at: number; data: PerfilPublicoResponse } | null = null;
let inflight: Promise<PerfilPublicoResponse> | null = null;

export const invalidatePerfilCorporativoPublicoCache = (): void => {
  cache = null;
  inflight = null;
};

/** Perfil corporativo público: una sola petición compartida por todos los componentes. */
export const fetchPerfilCorporativoPublico = async (): Promise<PerfilPublicoResponse> => {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.data;
  if (inflight) return inflight;

  const promise: Promise<PerfilPublicoResponse> = apiFetch('/api/configuracion/listar/coporativo/perfil/publico', {
    method: 'GET',
    useAuth: false,
    logoutOn401: false,
  })
    .then((data: PerfilPublicoResponse) => {
      // Solo si nadie invalidó mientras volaba la petición.
      if (inflight === promise && data?.ok && data?.perfil) cache = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      if (inflight === promise) inflight = null;
    });

  inflight = promise;
  return promise;
};

if (typeof window !== 'undefined') {
  window.addEventListener(CONTENIDO_PUBLICO_EVENT, (evento: Event) => {
    const recurso = (evento as CustomEvent<{ recurso?: string }>).detail?.recurso;
    if (recurso !== RECURSO_PERFIL) return;
    invalidatePerfilCorporativoPublicoCache();
    window.dispatchEvent(new Event(PERFIL_CORPORATIVO_UPDATED_EVENT));
  });
}
