import { apiFetch } from './api';
import productosService, { type BackendProducto } from './productosService';

export type PipelineBLevel = {
  gen: number;
  percent: number;
  levelId?: string;
  _id?: string;
};

export type PipelineBOriginConfig = {
  _id?: string;
  iud?: string;
  originType: string;
  originId: string;
  estado?: boolean;
  levels: PipelineBLevel[];
  createdAt?: string;
  updatedAt?: string;
};

export type PipelineBOriginPayload = {
  originType: string;
  originId: string;
  levels: PipelineBLevel[];
  estado?: boolean;
};

/** Configuración única del árbol de comisiones por venta referida (sponsor en refeClient). */
export const VENTA_REFERIDO_ARBOL = {
  originType: 'venta-referido',
  originId: '000000000000000000000001',
} as const;

const dashboardVentaService = {
  async listarProductos(): Promise<BackendProducto[]> {
    return productosService.listarProductosVentasAdmin();
  },

  async listarConfiguraciones(): Promise<PipelineBOriginConfig[]> {
    const response = await apiFetch('/api/comisiones-origen/', { method: 'GET' });
    return (response?.data ?? []) as PipelineBOriginConfig[];
  },

  async obtenerCapacidadesArbolReferido(): Promise<{ puedeAgregarGeneracion: boolean; puedeConfigurarAlcance: boolean }> {
    const response = await apiFetch('/api/comisiones-origen/arbol-venta-referido', { method: 'GET' });
    return { puedeAgregarGeneracion: response?.capacidades?.puedeAgregarGeneracion === true, puedeConfigurarAlcance: response?.capacidades?.puedeConfigurarAlcance === true };
  },

  /** Una respuesta coherente para configuracion y capacidades; el editor no coordina dos GET del mismo recurso. */
  async obtenerEstadoArbolReferido() {
    const response = await apiFetch('/api/comisiones-origen/arbol-venta-referido', { method: 'GET' });
    return { config: (response?.data ?? null) as PipelineBOriginConfig | null,
      capacidades: { puedeAgregarGeneracion: response?.capacidades?.puedeAgregarGeneracion === true,
        puedeConfigurarAlcance: response?.capacidades?.puedeConfigurarAlcance === true } };
  },

  async obtenerConfiguracionArbolReferido(): Promise<PipelineBOriginConfig | null> {
    const response = await apiFetch('/api/comisiones-origen/arbol-venta-referido', {
      method: 'GET',
    });
    return (response?.data ?? null) as PipelineBOriginConfig | null;
  },

  async guardarNivelesOrigen(payload: PipelineBOriginPayload): Promise<PipelineBOriginConfig> {
    const response = await apiFetch('/api/comisiones-origen/niveles', {
      method: 'PUT',
      body: payload,
    });
    return response?.data as PipelineBOriginConfig;
  },

  async crearConfiguracion(payload: PipelineBOriginPayload): Promise<PipelineBOriginConfig> {
    const response = await apiFetch('/api/comisiones-origen/', {
      method: 'POST',
      body: payload,
    });
    return response?.data as PipelineBOriginConfig;
  },

  async actualizarConfiguracion(id: string, payload: Partial<PipelineBOriginPayload>): Promise<PipelineBOriginConfig> {
    const response = await apiFetch(`/api/comisiones-origen/${id}`, {
      method: 'PUT',
      body: payload,
    });
    return response?.data as PipelineBOriginConfig;
  },
};

export default dashboardVentaService;
