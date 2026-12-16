import { apiFetch } from '@/app/services/api';
export type DominioPagoWompi = 'membresia' | 'productos';
export type DuracionWompi = { valor: number; unidad: 'MINUTOS' | 'HORAS' | 'DIAS' };
export type TiemposPagoWompi = { esperaConfirmacion: DuracionWompi; timeoutHttp: DuracionWompi;
  configurado?: boolean; esperaConfirmacionMs?: number; timeoutHttpMs?: number };
const url = (dominio: DominioPagoWompi) => dominio === 'membresia'
  ? '/api/membresia/seguridad/parametrizacion/tiempos-wompi' : '/api/productos/admin/tiempos-wompi';
export const consultarTiemposWompi = (dominio: DominioPagoWompi) => apiFetch(url(dominio));
export const guardarTiemposWompi = (dominio: DominioPagoWompi, body: TiemposPagoWompi) => apiFetch(url(dominio), { method: 'PUT', body });
