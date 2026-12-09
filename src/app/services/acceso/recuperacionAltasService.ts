/** Transporte autenticado del control plane; el servidor resuelve permisos e identidad de cada tarea. */
import { apiFetch } from '../api';
import type { EstadoRecuperacionAlta, ListaRecuperacionesAlta, TareaRecuperacionAlta } from '@/app/types/acceso/recuperacionAltas';

const base = '/api/registro/admin/recuperaciones-alta';
/** Consulta acotada; la cancelacion pertenece al ciclo de vida del hook. */
export function listarRecuperacionesAlta(estado: EstadoRecuperacionAlta | '', signal?: AbortSignal, despues = ''): Promise<ListaRecuperacionesAlta> {
  const query = [estado && `estado=${encodeURIComponent(estado)}`, despues && `despues=${encodeURIComponent(despues)}`].filter(Boolean).join('&');
  return apiFetch(`${base}${query ? `?${query}` : ''}`, { method: 'GET', signal });
}
/** Solicita el reintento de la misma tarea; nunca envia cuenta, rol, token ni payload de alta. */
export function reintentarRecuperacionAlta(id: string): Promise<{ tarea: TareaRecuperacionAlta }> {
  return apiFetch(`${base}/${encodeURIComponent(id)}/reintentar`, { method: 'POST' });
}

/** Evidencia de procesamiento, sin payload de cuenta ni permiso para reenviar. */
export function conciliarRecuperacionAlta(id: string): Promise<{ confirmado: boolean; tarea: TareaRecuperacionAlta; msg: string }> {
  return apiFetch(`${base}/${encodeURIComponent(id)}/conciliar`, { method: 'POST' });
}
