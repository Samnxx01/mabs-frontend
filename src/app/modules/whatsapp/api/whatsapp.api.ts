import { apiFetch } from '@/app/services/api';
import type { EnvioWhatsApp, EstadoWhatsApp, MensajeWhatsApp } from '../types/whatsapp.types';

const BASE = '/api/whatsapp';

interface RespuestaApi<T> {
  ok?: boolean;
  msg?: string;
  data?: T;
}

const datosDe = <T>(res: RespuestaApi<T>, respaldo: string): T => {
  if (!res?.ok || res.data === undefined) throw new Error(res?.msg || respaldo);
  return res.data;
};

/** Qué falta configurar, URL del webhook y número según Meta. */
export const consultarEstadoWhatsApp = async (): Promise<EstadoWhatsApp> =>
  datosDe(await apiFetch(`${BASE}/estado`, { method: 'GET', useAuth: true }), 'No se pudo consultar el estado.');

/** Suscribe la app a los webhooks de la cuenta de WhatsApp Business. */
export const suscribirWebhookWhatsApp = async (): Promise<void> => {
  datosDe(await apiFetch(`${BASE}/suscripcion`, { method: 'POST', useAuth: true }), 'No se pudo suscribir.');
};

/** Últimos mensajes enviados y recibidos. */
export const listarMensajesWhatsApp = async (): Promise<MensajeWhatsApp[]> =>
  datosDe(await apiFetch(`${BASE}/mensajes`, { method: 'GET', useAuth: true }), 'No se pudieron cargar los mensajes.');

/** Envía texto o plantilla. */
export const enviarMensajeWhatsApp = async (envio: EnvioWhatsApp): Promise<void> => {
  datosDe(await apiFetch(`${BASE}/mensajes`, { method: 'POST', useAuth: true, body: { ...envio } }), 'No se pudo enviar.');
};

/** Marca como leído un mensaje recibido. */
export const marcarLeidoWhatsApp = async (wamid: string): Promise<void> => {
  datosDe(
    await apiFetch(`${BASE}/mensajes/${encodeURIComponent(wamid)}/leido`, { method: 'POST', useAuth: true }),
    'No se pudo marcar como leído.',
  );
};
