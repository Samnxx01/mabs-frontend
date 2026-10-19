import { apiFetch } from '@/app/services/api';

export interface VinculacionAutomatica {
  id: string;
  metodo: string;
  apiPath: string;
  vista: string;
  usuario: string;
  fecha: string;
}

/** Evento de socket (solo super usuarios) con el que el servidor avisa que una API se vinculó sola a su vista. */
export const VINCULACION_AUTOMATICA_EVENTO = 'api-vinculada-automaticamente';

const vinculacionesAutomaticasService = {
  async listar(limite = 30): Promise<VinculacionAutomatica[]> {
    const resp = await apiFetch(`/api/seguridad/vinculaciones-automaticas?limite=${limite}`, { method: 'GET', logoutOn401: false });
    return (resp?.data ?? []) as VinculacionAutomatica[];
  },
};

export default vinculacionesAutomaticasService;
