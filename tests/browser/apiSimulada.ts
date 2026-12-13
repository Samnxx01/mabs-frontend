/** Transporte de fixture: solo origen local del servidor de pruebas y endpoints atendidos por memoria. */
export async function apiFetch(endpoint: string, opciones: RequestInit & { body?: unknown } = {}) {
  const url = new URL(endpoint, window.location.origin);
  if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) throw new Error('Red externa bloqueada por la auditoria.');
  const response = await fetch(url, { ...opciones, credentials: 'omit',
    headers: { 'Content-Type': 'application/json', 'x-audit-actor': (window as Window & { __auditActor?: string }).__auditActor || 'actor-a' },
    body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || 'Fallo simulado');
  return data;
}
export const apiFetchPublic = apiFetch;
