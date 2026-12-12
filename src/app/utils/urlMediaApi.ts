/** Configuracion de origen para medios; no carga API, sesion, React ni red. */
export interface EntornoMediaApi { produccion?: boolean; apiUrl?: string; apiBaseUrl?: string }

/** En produccion usa el mismo servidor que apiFetch; en desarrollo conserva el proxy local. */
export function resolverOrigenMediaApi(entorno: EntornoMediaApi): string {
  const base = (entorno.produccion ? entorno.apiUrl : '') || entorno.apiBaseUrl || '';
  return String(base).trim().replace(/\/+$/, '').replace(/\/api$/, '');
}

export const ORIGEN_MEDIA_API = resolverOrigenMediaApi({
  produccion: import.meta.env?.PROD,
  apiUrl: import.meta.env?.VITE_API_URL,
  apiBaseUrl: import.meta.env?.VITE_API_BASE_URL,
});

/** Completa solo rutas /api del servidor; conserva URLs externas y vistas previas blob/data. */
export function resolverUrlMediaApi(url: string, origen = ORIGEN_MEDIA_API): string {
  const valor = String(url || '').trim();
  if (!/^\/api(?:\/|$)/.test(valor) || !/^https?:\/\//i.test(origen)) return valor;
  return `${origen}${valor}`;
}
