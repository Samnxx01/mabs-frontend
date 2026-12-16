import { apiFetch } from './api';
export type ComisionVentaConfirmada = { id: string; referencia: string | null; fecha: string | null; estado: string; monto: number };
export type ComisionesVentasPagina = { pagina: number; hayMas: boolean; comisiones: ComisionVentaConfirmada[] };
export const consultarMisComisionesVentas = async (page: number): Promise<ComisionesVentasPagina> => {
  const response = await apiFetch(`/api/comisiones-pipeline-b/mis-comisiones?page=${page}`, { method: 'GET', cache: 'no-store' });
  return response.data;
};
export const consultarAprobacionComisionesVentas = async (): Promise<'MANUAL' | 'AUTOMATICA'> => {
  const response = await apiFetch('/api/comisiones-pipeline-b/configuracion', { method: 'GET', cache: 'no-store' });
  return response.data.modoAprobacion;
};
export const guardarAprobacionComisionesVentas = (modoAprobacion: 'MANUAL' | 'AUTOMATICA') =>
  apiFetch('/api/comisiones-pipeline-b/configuracion', { method: 'PUT', body: { modoAprobacion } });
