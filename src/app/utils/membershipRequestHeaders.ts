import { getAuthToken, TOKEN_CENTINELA } from '@/app/services/sesionService';

/** La invitación y la sesión son credenciales distintas y nunca comparten cabecera. */
export function membershipRequestHeaders(referidoToken: string, guestSessionId?: string): Record<string, string> {
  const headers: Record<string, string> = { referidos: referidoToken };
  const sesion = getAuthToken();
  if (sesion && sesion !== TOKEN_CENTINELA) {
    headers.metasploit = sesion;
    headers.Authorization = `Bearer ${sesion}`;
  }
  // Sin Authorization la autenticación por cookie puede recuperar la sesión HttpOnly.
  if (guestSessionId) headers['x-guest-session-id'] = guestSessionId;
  return headers;
}
