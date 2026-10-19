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

export interface EndpointASincronizar {
  method: string;
  path: string;
  /** 'runtime': lo grabó la grabadora; 'estatico': lo detectó el manifiesto (p. ej. un modal aún no abierto). */
  origen?: 'runtime' | 'estatico';
}

export type EstadoSincronizacion = 'vinculada' | 'ya_registrada' | 'invalida' | 'fallida';

export interface ResultadoSincronizacion {
  vista: string;
  recibidos: number;
  unicos: number;
  vinculadas: number;
  yaRegistradas: number;
  invalidas: number;
  fallidas: number;
  detalle: Array<{
    method: string;
    apiPath: string;
    estado: EstadoSincronizacion;
    motivo?: string;
    vistaPath?: string;
    origen?: string;
  }>;
}

const vinculacionesAutomaticasService = {
  async listar(limite = 30): Promise<VinculacionAutomatica[]> {
    const resp = await apiFetch(`/api/seguridad/vinculaciones-automaticas?limite=${limite}`, { method: 'GET', logoutOn401: false });
    return (resp?.data ?? []) as VinculacionAutomatica[];
  },

  /** Vincula de una vez todos los endpoints de la vista (solo DIOS; el backend aplica la política del auto-vínculo). */
  async sincronizarVista(vista: string, endpoints: EndpointASincronizar[]): Promise<ResultadoSincronizacion> {
    const resp = await apiFetch('/api/seguridad/vinculaciones-automaticas/sincronizar-vista', {
      method: 'POST',
      body: { vista, endpoints },
      logoutOn401: false,
    });
    return resp?.data as ResultadoSincronizacion;
  },
};

export default vinculacionesAutomaticasService;
