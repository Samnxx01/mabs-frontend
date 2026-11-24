import { apiFetch } from '../api';

const base = `${import.meta.env.VITE_API_BASE_URL ?? '/api'}/seguridad/rutas/importar-json`;
export type PlanImportacionRuta = { estado: 'CREAR' | 'EXISTE'; registro: { name: string; component: string; path: string } };

export async function puedeImportarRutasJson(): Promise<boolean> {
  try {
    const response = await apiFetch(`${base}/capacidad`, { method: 'GET' });
    return response.success === true && response.data?.puedeImportar === true;
  } catch { return false; }
}

export async function leerJsonRutas(file: File): Promise<unknown> {
  if (file.size > 128 * 1024) throw new Error('El archivo debe pesar como máximo 128 KB.');
  try { return JSON.parse(await file.text()); }
  catch { throw new Error('El archivo no contiene JSON válido.'); }
}

export async function importarRutasDesdeJson(json: unknown, aplicar: boolean): Promise<PlanImportacionRuta[]> {
  const response = await apiFetch(base, { method: 'POST', body: JSON.stringify({ json, aplicar }) });
  if (!response.success) throw new Error(response.message || 'No se pudo importar el JSON.');
  return response.data;
}
