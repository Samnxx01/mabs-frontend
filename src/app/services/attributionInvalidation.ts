/** Invalidacion de un intento en esta pestana; no revoca enlaces compartidos del patrocinador. */
const STORAGE = 'mabs_public_attribution_v1';
const REVOKED = 'mabs_invalidated_attribution_v1';
const QUERY_KEYS = ['ref', 'guestSessionId', 'originType', 'originId', 'flow', 'redirectTo', 'at', 'st', 'linkCode', 'codigoReferido', 'pipelineB', 'allowGuestProductCheckout'];

function record(raw: string | null): Record<string, string> {
  try { return JSON.parse(raw || '{}') || {}; } catch { return {}; }
}
function identities(value: Record<string, string>): string[] {
  const result: string[] = [];
  if (value.guestSessionId) result.push('guest:' + value.guestSessionId);
  if (value.ref) result.push('ref:' + value.ref);
  const code = value.at || value.st || value.linkCode || value.codigoReferido;
  if (code) result.push('code:' + code.toUpperCase());
  return result;
}
export function isInvalidatedAttributionSearch(search: string): boolean {
  try {
    const blocked: string[] = JSON.parse(sessionStorage.getItem(REVOKED) || '[]');
    const incoming = Object.fromEntries(new URLSearchParams(search.replace(/^\?/, '')));
    return identities(incoming).some(identity => blocked.includes(identity));
  } catch { return false; }
}
export function stripAttributionFromPath(path: string): string {
  const url = new URL(path, 'https://internal.invalid');
  QUERY_KEYS.forEach(key => url.searchParams.delete(key));
  return url.pathname + url.search + url.hash;
}
export function invalidateAttributionAttempt(search = ''): void {
  try {
    const stored = record(sessionStorage.getItem(STORAGE));
    const incoming = Object.fromEntries(new URLSearchParams(search.replace(/^\?/, '')));
    const previous: string[] = JSON.parse(sessionStorage.getItem(REVOKED) || '[]');
    sessionStorage.setItem(REVOKED, JSON.stringify([...new Set([...previous, ...identities(stored), ...identities(incoming)])].slice(-120)));
    const guests = [stored.guestSessionId, incoming.guestSessionId, sessionStorage.getItem('mabs_guest_session_id')];
    const cartSession = localStorage.getItem('mabs_cart_session_id');
    if (cartSession && guests.includes(cartSession)) localStorage.removeItem('mabs_cart_session_id');
    if (guests.includes(localStorage.getItem('mabs_cart_attribution_session'))) localStorage.removeItem('mabs_cart_attribution_session');
  } catch { /* El almacenamiento puede estar restringido por el navegador. */ }
  for (const key of [STORAGE, 'mabs_guest_session_id', 'mabs_referidos_flow']) {
    try { sessionStorage.removeItem(key); } catch { /* ignore */ }
  }
}