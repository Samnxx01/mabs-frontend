import { apiFetch } from '@/app/services/api';
import type { ClaveSistema, EstadoSincronizacion, ResultadoEnBloque } from '../types/clavesSistema.types';

const BASE = '/api/seguridad/claves-sistema';

/** Respuesta común del backend: `{ ok, data }` o `{ ok: false, msg }`. */
interface RespuestaApi<T> {
  ok?: boolean;
  msg?: string;
  data?: T;
}

const ruta = (nombre: string): string => `${BASE}/${encodeURIComponent(nombre)}`;

/** Estado de cada clave parametrizable (sin valores). */
export const listarClavesSistema = async (): Promise<ClaveSistema[]> => {
  const res: RespuestaApi<ClaveSistema[]> = await apiFetch(BASE, { method: 'GET', useAuth: true });
  return Array.isArray(res?.data) ? res.data : [];
};

/** Estado de la sincronización desde el .env del backend. */
export const consultarSincronizacion = async (): Promise<EstadoSincronizacion | null> => {
  const res: RespuestaApi<EstadoSincronizacion> = await apiFetch(`${BASE}/sincronizacion`, { method: 'GET', useAuth: true });
  return res?.data ?? null;
};

/** Copia al servidor las claves del .env que falten; devuelve cuántas se copiaron. */
export const sincronizarClaves = async (): Promise<number> => {
  const res: RespuestaApi<{ creadas: string[] }> = await apiFetch(`${BASE}/sincronizacion`, { method: 'POST', useAuth: true });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo sincronizar.');
  return res.data?.creadas.length ?? 0;
};

const BASE_URLS = '/api/seguridad/dominios-parametros/sincronizacion';

/** Estado de la sincronización de las URLs del .env hacia apisdominios. */
export const consultarSincronizacionUrls = async (): Promise<EstadoSincronizacion | null> => {
  const res: RespuestaApi<EstadoSincronizacion> = await apiFetch(BASE_URLS, { method: 'GET', useAuth: true });
  return res?.data ?? null;
};

/** Copia a apisdominios las URLs del .env que falten; devuelve cuántas. */
export const sincronizarUrls = async (): Promise<number> => {
  const res: RespuestaApi<{ creadas: string[] }> = await apiFetch(BASE_URLS, { method: 'POST', useAuth: true });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo sincronizar.');
  return res.data?.creadas.length ?? 0;
};

/** Crea y activa un solo parámetro de URL con su valor del .env. */
export const activarUrlDesdeEntorno = async (nombre: string): Promise<void> => {
  const res: RespuestaApi<{ creadas: string[] }> = await apiFetch(BASE_URLS, { method: 'POST', useAuth: true, body: { nombre } });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo activar.');
};

/** Valor actual de una variable. El backend solo lo entrega al DIOS raíz; lanza con su motivo en otro caso. */
export const consultarValorClave = async (nombre: string): Promise<string> => {
  const res: RespuestaApi<{ valorBase64: string }> = await apiFetch(`${ruta(nombre)}/valor`, { method: 'GET', useAuth: true });
  if (!res?.ok || !res.data) throw new Error(res?.msg || 'No se pudo consultar el valor.');
  return new TextDecoder().decode(Uint8Array.from(atob(res.data.valorBase64), (c) => c.charCodeAt(0)));
};

/** Guarda o reemplaza el valor de una variable. */
export const guardarClaveSistema = async (nombre: string, valor: string): Promise<void> => {
  const res: RespuestaApi<ClaveSistema> = await apiFetch(ruta(nombre), { method: 'PUT', useAuth: true, body: { valor } });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo guardar la clave.');
};

/** Activa o desactiva una clave parametrizada. */
export const cambiarEstadoClave = async (nombre: string, estado: boolean): Promise<void> => {
  const res: RespuestaApi<ClaveSistema> = await apiFetch(`${ruta(nombre)}/estado`, { method: 'PATCH', useAuth: true, body: { estado } });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo cambiar el estado.');
};

/** Activa o desactiva varias variables parametrizadas. */
export const cambiarEstadoEnBloque = async (nombres: string[], estado: boolean): Promise<ResultadoEnBloque> => {
  const res: RespuestaApi<ResultadoEnBloque> = await apiFetch(`${BASE}/estado`, { method: 'PATCH', useAuth: true, body: { nombres, estado } });
  if (!res?.ok || !res.data) throw new Error(res?.msg || 'No se pudo cambiar el estado.');
  return res.data;
};

/** Quita la clave de la colección: el backend vuelve a leerla del entorno. */
export const eliminarClaveSistema = async (nombre: string): Promise<void> => {
  const res: RespuestaApi<ClaveSistema> = await apiFetch(ruta(nombre), { method: 'DELETE', useAuth: true });
  if (!res?.ok) throw new Error(res?.msg || 'No se pudo quitar la clave.');
};
