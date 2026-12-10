import { apiFetch, apiFetchPublic } from './api';

export interface ModeloNegocioBoton {
  texto: string;
  ruta: string;
}

/** Banner de invitación al final de la vista; sin título ni descripción no se muestra. */
export interface ModeloNegocioBanner {
  badge: string;
  titulo: string;
  descripcion: string;
  textoBoton: string;
  imagen: string;
}

export interface ModeloNegocioContenido {
  banner?: ModeloNegocioBanner;
  hero: { badge: string; tituloLinea1: string; tituloLinea2: string; subtitulo: string; videoUrl?: string };
  resumen: { titulo: string; parrafos: { texto: string }[] };
  flujo: { titulo: string; subtitulo: string; pasos: { titulo: string; descripcion: string }[] };
  cta: {
    titulo: string;
    subtitulo: string;
    botonPrimario: ModeloNegocioBoton;
    botonSecundario: ModeloNegocioBoton;
    nota: string;
  };
}

export interface ModeloNegocioItem {
  iud: string;
  nombre: string;
  activo: boolean;
  fechaActualizacion?: string;
  contenido: ModeloNegocioContenido;
}

export interface ModeloNegocioPayload {
  nombre: string;
  contenido: ModeloNegocioContenido;
  activo?: boolean;
}

interface ModeloNegocioPublicoResponse {
  ok: boolean;
  contenido: ModeloNegocioContenido;
}

interface ModeloNegocioListaResponse {
  ok: boolean;
  items: ModeloNegocioItem[];
}

interface ModeloNegocioItemResponse {
  ok: boolean;
  msg?: string;
  item: ModeloNegocioItem;
}

const BASE = '/api/modelo-negocio';

// Sin JWT — para la página pública /modelo-negocio (versión activa)
export const obtenerModeloNegocioPublico = (): Promise<ModeloNegocioPublicoResponse> =>
  apiFetchPublic(`${BASE}/publica`);

// Con JWT — solo desde el admin
export const listarModeloNegocio = (): Promise<ModeloNegocioListaResponse> =>
  apiFetch(BASE, { method: 'GET' });

export const crearModeloNegocio = (payload: ModeloNegocioPayload): Promise<ModeloNegocioItemResponse> =>
  apiFetch(BASE, { method: 'POST', body: payload });

export const actualizarModeloNegocio = (
  id: string,
  payload: Omit<ModeloNegocioPayload, 'activo'>,
): Promise<ModeloNegocioItemResponse> =>
  apiFetch(`${BASE}/${id}`, { method: 'PUT', body: payload });

export const activarModeloNegocio = (id: string): Promise<ModeloNegocioItemResponse> =>
  apiFetch(`${BASE}/${id}/activar`, { method: 'PATCH' });

export const eliminarModeloNegocio = (id: string): Promise<{ ok: boolean; msg?: string }> =>
  apiFetch(`${BASE}/${id}`, { method: 'DELETE' });
