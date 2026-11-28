import { apiFetch } from './api';

export interface SeleccionDiagnostico { backend: string; frontend: string; ofuscarErrores: boolean; entorno?: string; }
export interface ConfiguracionDiagnostico {
  estadosParametros?: Array<{ nombre: string; estado: 'ACTIVO' | 'INACTIVO' | 'SIN_CONFIGURAR' | 'INVALIDO'; valor: string | null; fuente: string | null }>;
  puedeEditar: boolean;
  entorno?: string;
  opciones?: { backend: string[]; frontend: string[] };
  seleccion?: { backend: string; frontend: string };
  efectivo?: { backend: string[]; frontend: string[]; entorno: string };
  ofuscarErrores?: boolean;
}
const endpoint = '/api/health/configuracion-dominios';
export async function consultarConfiguracionDiagnostico(): Promise<ConfiguracionDiagnostico> {
  const respuesta = await apiFetch(endpoint, { method: 'GET', logoutOn401: false, proposito: 'sesion' });
  return respuesta.data;
}
export async function guardarConfiguracionDiagnostico(valores: SeleccionDiagnostico): Promise<ConfiguracionDiagnostico> {
  const respuesta = await apiFetch(endpoint, { method: 'PUT', body: valores, logoutOn401: false });
  return respuesta.data;
}
