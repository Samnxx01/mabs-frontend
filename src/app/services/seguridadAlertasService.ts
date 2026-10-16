import { apiFetch } from './api';

export type TiempoSeguridad = { cantidad: number; unidad: 'MINUTOS' | 'HORAS'; minutos: number };

export type LimitadorConfig = {
  clave: string;
  etiqueta: string;
  grupo: string;
  ventanaMinutos: number | null;
  valor: number | null;
  personalizado: boolean;
  activo: boolean;
};

export type AlertasConfig = {
  activo: boolean;
  umbral: number;
  ventanaMinutos: number;
  cooldownMinutos: number;
  correos: string[];
};

export type NewRelicConfig = {
  enviarEventosSeguridad: boolean;
  enviarEventosLimite: boolean;
  enviarEventosAlerta: boolean;
};

export type SeguridadAlertasConfig = {
  catalogoTiempos: TiempoSeguridad[];
  limitadores: LimitadorConfig[];
  limites: { minimo: number; maximo: number };
  ipsExcluidas: string[];
  alertas: AlertasConfig;
  newRelic: NewRelicConfig;
  estadoNewRelic: { habilitado: boolean; conectado: boolean; aplicacion: string | null };
  actualizadoEl: string | null;
};

export type SeguridadAlertasPayload = {
  limitadores: Record<string, number | null>;
  ventanasMinutos: Record<string, number | null>;
  limitadoresActivos: Record<string, boolean>;
  ipsExcluidas: string[];
  alertas: AlertasConfig;
  newRelic: NewRelicConfig;
};

const URL_BASE = '/api/seguridad/config-limitadores-alertas';

export const seguridadAlertasService = {
  async guardarTiempos(tiempos: TiempoSeguridad[]): Promise<TiempoSeguridad[]> {
    const resp = await apiFetch(URL_BASE + '/tiempos', { method: 'PUT', body: { tiempos: tiempos.map(({ cantidad, unidad }) => ({ cantidad, unidad })) } });
    return resp?.data as TiempoSeguridad[];
  },
  async obtener(): Promise<SeguridadAlertasConfig> {
    const resp = await apiFetch(URL_BASE, { method: 'GET' });
    return resp?.data as SeguridadAlertasConfig;
  },

  async guardar(payload: SeguridadAlertasPayload): Promise<SeguridadAlertasConfig> {
    const resp = await apiFetch(URL_BASE, { method: 'PUT', body: payload });
    return resp?.data as SeguridadAlertasConfig;
  },
};
