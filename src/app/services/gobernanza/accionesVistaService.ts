import { apiFetch } from '@/app/services/api';

/** Consulta y normaliza los m?todos heredados; el hook decide c?mo reflejarlos en pantalla. */
export async function obtenerMetodosAccionesVista(paths: string[]): Promise<string[]> {
  const res: any = await apiFetch(`/api/seguridad/rutas/mis-acciones?paths=${encodeURIComponent(paths.join(','))}`, { method: 'GET' });
  const lista: string[] = Array.isArray(res?.data?.metodos) ? res.data.metodos : [];
  return lista.map((metodo) => String(metodo).toUpperCase());
}
