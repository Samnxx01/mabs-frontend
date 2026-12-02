import { apiFetch } from '../api';

const base = `${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/importar-json`;

/** Tamaño máximo del archivo (la exportación completa de rutas pesa cientos de KB). */
export const MAX_BYTES_IMPORTACION_RUTAS = 5 * 1024 * 1024;

/**
 * Resultado por ruta: CREAR (nueva, se insertará), EXISTE (ya está igual, no se toca), DUPLICADA (se omite: ya hay una ruta con el
 * mismo path, id o componente) o CONFLICTO (nueva pero con referencias imposibles de resolver; bloquea la importación).
 * `detalle` explica por qué se omite o por qué hay conflicto.
 */
export type PlanImportacionRuta = {
  estado: 'CREAR' | 'EXISTE' | 'DUPLICADA' | 'CONFLICTO';
  registro: { name: string; component: string; path: string };
  detalle?: string;
};

export async function puedeImportarRutasJson(): Promise<boolean> {
  try {
    const response = await apiFetch(`${base}/capacidad`, { method: 'GET' });
    return response.success === true && response.data?.puedeImportar === true;
  } catch { return false; }
}

export async function leerJsonRutas(file: File): Promise<unknown> {
  if (file.size > MAX_BYTES_IMPORTACION_RUTAS) throw new Error('El archivo debe pesar como máximo 5 MB.');
  try { return JSON.parse(await file.text()); }
  catch { throw new Error('El archivo no contiene JSON válido.'); }
}

/**
 * Envía el JSON al backend. La exportación de MongoDB (un array con `$oid`/`$date` e ids reales) viaja como TEXTO en
 * `jsonTexto`, porque los filtros globales de la API rechazan claves con `$` e ids sin ofuscar dentro de objetos;
 * el backend la interpreta y valida por su cuenta. El formato de plantilla (objeto con `version`) sigue yendo como `json`.
 */
export async function importarRutasDesdeJson(json: unknown, aplicar: boolean): Promise<PlanImportacionRuta[]> {
  const cuerpo = Array.isArray(json) ? { jsonTexto: JSON.stringify(json), aplicar } : { json, aplicar };
  // apiFetch ya serializa el cuerpo: se entrega el objeto (un texto ya serializado llegaría codificado dos veces).
  const response = await apiFetch(base, { method: 'POST', body: cuerpo });
  if (!response.success) throw new Error(response.message || 'No se pudo importar el JSON.');
  return response.data;
}
