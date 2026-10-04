import { apiFetch, apiFetchPublic } from './api';

export const REDES_SOCIALES = ['facebook', 'instagram', 'twitter', 'youtube', 'linkedin', 'whatsapp'] as const;

export type RedSocial = (typeof REDES_SOCIALES)[number];

export type RedesSociales = Record<RedSocial, string>;

interface RedesSocialesResponse {
  ok: boolean;
  msg?: string;
  redes: Partial<RedesSociales>;
}

/** Completa las redes ausentes con cadena vacía (= red oculta en el footer). */
export const completarRedes = (redes?: Partial<RedesSociales> | null): RedesSociales =>
  Object.fromEntries(REDES_SOCIALES.map((red) => [red, redes?.[red] ?? ''])) as RedesSociales;

// Sin JWT — footer público
export const obtenerRedesSocialesPublico = (): Promise<RedesSocialesResponse> =>
  apiFetchPublic('/api/redes-sociales/publica');

// Con JWT — solo desde el admin
export const guardarRedesSociales = (redes: RedesSociales): Promise<RedesSocialesResponse> =>
  apiFetch('/api/redes-sociales', { method: 'PUT', body: { redes } });
