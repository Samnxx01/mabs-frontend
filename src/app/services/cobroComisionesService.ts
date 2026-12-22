import { apiFetch } from './api';
import type { EstadoCobro, ResumenCobro, ListaCobros, ParametroCobro } from '../application/membresia/tiposCobro';

export type { EstadoCobro, CobroComision, MotivoSinCobro, ResumenCobro, ParametroCobro, CobroRecibido, ListaCobros } from '../application/membresia/tiposCobro';

const PROPIO = '/api/membresia/seguridad/mi-membresia/cobro-comisiones';
export const consultarCobroComisiones = async (): Promise<ResumenCobro> => apiFetch(PROPIO, { method: 'GET', cache: 'no-store' });
export const solicitarCobroComisiones = async (): Promise<{ solicitado: boolean; monto: number }> => apiFetch(PROPIO, { method: 'POST' });

const ADMIN = '/api/membresia/seguridad/parametrizacion/cobro-comisiones';
export const consultarCobrosRecibidos = async (estado: EstadoCobro, pagina: number): Promise<ListaCobros> =>
  apiFetch(`${ADMIN}?estado=${estado}&pagina=${pagina}`, { method: 'GET', cache: 'no-store' });
export const guardarParametroCobro = (body: ParametroCobro) => apiFetch(ADMIN, { method: 'PUT', body });
export const confirmarPagoCobro = (id: string, referenciaPago: string) =>
  apiFetch(`${ADMIN}/${encodeURIComponent(id)}/pagar`, { method: 'POST', body: { referenciaPago } });
export const rechazarCobro = (id: string, motivo: string) =>
  apiFetch(`${ADMIN}/${encodeURIComponent(id)}/rechazar`, { method: 'POST', body: { motivo } });
