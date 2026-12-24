import { apiFetch } from '@/app/services/api';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { registrarCacheSesion } from '@/app/services/sesion/cachesSesion';

const BASE = '/api/bloqueos-formulario';

/** Evento de socket con el que el servidor avisa que cambió algún bloqueo de formulario. */
export const FORMULARIO_BLOQUEO_EVENTO = 'formulario-bloqueo-actualizado';

export interface FormularioBloqueo {
  id: string;
  recurso: string;
  registroId: string;
  usuarioCorreo: string;
  usuarioNombre: string;
  rol: string;
  vista: string;
  desde: string;
  expira: string;
  /** El bloqueo es de la sesión actual. */
  propio: boolean;
}

export interface ResultadoAdquirir {
  bloqueado: boolean;
  propio: boolean;
  bloqueo: FormularioBloqueo | null;
}

export interface ResultadoRenovar {
  perdido: boolean;
  bloqueo: FormularioBloqueo | null;
}

const datos = <T,>(respuesta: unknown): T => leerProp(respuesta, 'data') as T;

const LISTA_TTL_MS = 5_000;
let listaCache: { at: number; promesa: Promise<FormularioBloqueo[]> } | null = null;

const formularioBloqueoService = {
  async adquirir(recurso: string, registroId: string): Promise<ResultadoAdquirir> {
    const vista = typeof window !== 'undefined' ? window.location.pathname : '';
    return datos(await apiFetch(`${BASE}/adquirir`, { method: 'POST', body: { recurso, registroId, vista } }));
  },

  async renovar(recurso: string, registroId: string): Promise<ResultadoRenovar> {
    return datos(await apiFetch(`${BASE}/renovar`, { method: 'POST', body: { recurso, registroId } }));
  },

  async estado(recurso: string, registroId: string): Promise<ResultadoAdquirir> {
    const params = new URLSearchParams({ recurso, registroId });
    return datos(await apiFetch(`${BASE}/estado?${params.toString()}`, { method: 'GET' }));
  },

  async liberar(recurso: string, registroId: string): Promise<void> {
    await apiFetch(`${BASE}/liberar`, { method: 'POST', body: { recurso, registroId }, logoutOn401: false });
  },

  /**
   * Lista de bloqueos vigentes. Las llamadas simultáneas comparten una sola petición (single-flight) y el resultado
   * se reutiliza `LISTA_TTL_MS`; `forzar` ignora la caché (p. ej. al abrir el panel o tras desbloquear).
   */
  listar(forzar = false): Promise<FormularioBloqueo[]> {
    const ahora = Date.now();
    if (!forzar && listaCache && ahora - listaCache.at < LISTA_TTL_MS) return listaCache.promesa;
    const promesa = apiFetch(BASE, { method: 'GET', logoutOn401: false })
      .then((respuesta: unknown) => datos<FormularioBloqueo[]>(respuesta) ?? [])
      .catch((error: unknown) => {
        if (listaCache?.promesa === promesa) listaCache = null;
        throw error;
      });
    listaCache = { at: ahora, promesa };
    return promesa;
  },

  /** Quita el bloqueo de otro usuario (solo super usuario o usuario principal; el servidor lo valida). */
  async desbloquear(id: string): Promise<void> {
    await apiFetch(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export default formularioBloqueoService;

registrarCacheSesion(() => { listaCache = null; });
