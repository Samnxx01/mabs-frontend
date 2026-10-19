import { apiFetch } from '@/app/services/api';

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

const datos = <T,>(respuesta: any): T => respuesta?.data as T;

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

  async listar(): Promise<FormularioBloqueo[]> {
    return datos<FormularioBloqueo[]>(await apiFetch(BASE, { method: 'GET', logoutOn401: false })) ?? [];
  },

  /** Quita el bloqueo de otro usuario (solo super usuario o usuario principal; el servidor lo valida). */
  async desbloquear(id: string): Promise<void> {
    await apiFetch(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export default formularioBloqueoService;
