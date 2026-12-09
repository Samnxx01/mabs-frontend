import { apiFetch } from './api';

export interface TerminosRegistro {
  id: string;
  nombre: string;
  fecha: string;
  mimetype: 'application/pdf';
  data: string;
}

/** Consulta únicamente el documento que la administración publicó para el registro. */
export const obtenerTerminosRegistro = (): Promise<{ documento: TerminosRegistro | null }> => apiFetch(
  '/api/config/parametrizacion/terminos-registro', { method: 'GET', useAuth: false },
);

/** Publica una nueva versión sin sobrescribir el historial en documentos legales. */
export function publicarTerminosRegistro(archivo: File) {
  const body = new FormData();
  body.append('archivo', archivo);
  return apiFetch('/api/config/parametrizacion/terminos-registro', { method: 'POST', body });
}
