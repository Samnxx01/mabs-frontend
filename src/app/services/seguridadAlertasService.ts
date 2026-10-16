import { apiFetch } from './api';

export type LimitadorConfig = {
  clave: string;
  etiqueta: string;
  grupo: string;
  ventanaMinutos: number;
  defecto: number;
  valor: number;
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
  limitadores: LimitadorConfig[];
  limites: { minimo: number; maximo: number };
  ipsExcluidas: string[];
  alertas: AlertasConfig;
  newRelic: NewRelicConfig;
  estadoNewRelic: { habilitado: boolean; conectado: boolean; aplicacion: string | null };
  actualizadoEl: string | null;
};

export type SeguridadAlertasPayload = {
  limitadores: Record<string, number>;
  limitadoresActivos: Record<string, boolean>;
  ipsExcluidas: string[];
  alertas: AlertasConfig;
  newRelic: NewRelicConfig;
};

const URL_BASE = '/api/seguridad/config-limitadores-alertas';

export const seguridadAlertasService = {
  async obtener(): Promise<SeguridadAlertasConfig> {
    const resp = await apiFetch(URL_BASE, { method: 'GET' });
    return resp?.data as SeguridadAlertasConfig;
  },

  async guardar(payload: SeguridadAlertasPayload): Promise<SeguridadAlertasConfig> {
    const resp = await apiFetch(URL_BASE, { method: 'PUT', body: payload });
    return resp?.data as SeguridadAlertasConfig;
  },
};
