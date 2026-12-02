/**
 * Formateo de presentación compartido por los services del módulo de compras (§12.1: cálculos de presentación
 * viven en services, no en componentes). Funciones puras, sin red ni React.
 * EN: Pure presentation formatters (money, dates, query strings) shared by the purchasing services.
 */

/** Formatea un valor monetario en COP sin decimales innecesarios. */
export const formatearMoneda = (valor: unknown, moneda = 'COP'): string => {
  const n = Number(valor);
  if (!Number.isFinite(n)) return '—';
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda || 'COP', maximumFractionDigits: 2 }).format(n);
  } catch {
    return n.toLocaleString('es-CO');
  }
};

/** Formatea una cantidad con hasta 6 decimales. */
export const formatearCantidad = (valor: unknown): string => {
  const n = Number(valor);
  return Number.isFinite(n) ? n.toLocaleString('es-CO', { maximumFractionDigits: 6 }) : '—';
};

/** Formatea fecha ISO como `dd/mm/aaaa hh:mm` (zona local). */
export const formatearFechaHora = (valor: unknown): string => {
  if (!valor) return '—';
  const d = new Date(String(valor));
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
};

/** Formatea fecha ISO como `dd/mm/aaaa`. */
export const formatearFecha = (valor: unknown): string => {
  if (!valor) return '—';
  const d = new Date(String(valor));
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-CO');
};

/** Convierte una fecha ISO a `yyyy-mm-dd` (valor de `<input type="date">`). */
export const aInputFecha = (valor: unknown): string => {
  if (!valor) return '';
  const d = new Date(String(valor));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

/** Arma un query string omitiendo valores vacíos. */
export const armarQuery = (params: Record<string, unknown>): string => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') q.set(k, String(v).trim());
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

/** Convierte el código de una acción (`REGISTRAR_NC`) en el slug de la URL (`registrar-nc`). */
export const slugAccion = (accion: string): string => String(accion || '').trim().toLowerCase().replace(/_/g, '-');

/** Convierte un código (`REGISTRAR_NC`) en una etiqueta legible (`Registrar nc`). */
export const etiquetaDeCodigo = (codigo: string): string => {
  const t = String(codigo || '').trim().toLowerCase().replace(/_/g, ' ');
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
};
