import { apiFetch } from './api';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';
import {
  mapearAuditoriaReseteos, mapearEstadoReseteo, type EstadoReseteoSecuencia, type PaginaAuditoriaReseteos,
} from '@/app/utils/billing/estadoReseteoSecuencia';


export type TipoLimiteRegistros = 'CON_LIMITE' | 'SIN_LIMITE';
export type TipoSecuenciaEmision = string;

export type BillingSecuencialTipoConfig = DocumentoSoporteTipoConfig & {
  tipoLimiteRegistros?: TipoLimiteRegistros;
  limiteAlcanzado?: boolean;
  facturacionSoporteDocumentoId?: string;
  secuencia?: number;
  proximoConsecutivo?: number;
  reset?: {
    siguiente?: number;
    proximoConsecutivo?: number;
  };
  recalculo?: {
    ultimaEmitida?: number;
    secuencia?: number;
    siguiente?: number;
    proximoConsecutivo?: number;
    totalEmitidos?: number;
  };
};

const billingSecuencialService = {
  async listarTiposConfig(): Promise<BillingSecuencialTipoConfig[]> {
    const resp = await apiFetch('/api/billing/facturacion-soporte-documento', { method: 'GET' });
    return (resp?.data ?? []) as BillingSecuencialTipoConfig[];
  },

  async crearTipoConfig(payload: {
    codigo: string;
    nombre: string;
    descripcion?: string;
    prefijo?: string;
    padding?: number;
    tipoSecuencia?: TipoSecuenciaEmision;
    clasificacionEmisionId?: number | string | null;
    tipoLimiteRegistros?: TipoLimiteRegistros;
    maxRegistrosSecuencia?: number | null;
    dominioSecuencia?: 'VENTA' | 'INVENTARIO';
  }): Promise<BillingSecuencialTipoConfig> {
    const resp = await apiFetch('/api/billing/facturacion-soporte-documento', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as BillingSecuencialTipoConfig;
  },

  async actualizarTipoConfig(
    codigo: string,
    payload: Partial<Pick<
      BillingSecuencialTipoConfig,
      | 'codigo'
      | 'nombre'
      | 'descripcion'
      | 'prefijo'
      | 'padding'
      | 'tipoSecuencia'
      | 'clasificacionEmisionId'
      | 'tipoLimiteRegistros'
      | 'maxRegistrosSecuencia'
      | 'dominioSecuencia'
      | 'activo'
      | 'sincronizacionAutomatica'
    >>,
  ): Promise<BillingSecuencialTipoConfig> {
    const resp = await apiFetch(`/api/billing/facturacion-soporte-documento/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    });
    return resp?.data as BillingSecuencialTipoConfig;
  },

  async recalcularTipoConfig(codigo: string): Promise<BillingSecuencialTipoConfig> {
    const resp = await apiFetch(
      `/api/billing/facturacion-soporte-documento/${encodeURIComponent(codigo)}/recalcular`,
      { method: 'POST' },
    );
    return resp?.data as BillingSecuencialTipoConfig;
  },

  async resetearTipoConfig(
    codigo: string,
    payload?: { prefijo?: string; padding?: number },
  ): Promise<BillingSecuencialTipoConfig> {
    const resp = await apiFetch(
      `/api/billing/facturacion-soporte-documento/${encodeURIComponent(codigo)}/resetear`,
      { method: 'POST', body: payload ?? {} },
    );
    return resp?.data as BillingSecuencialTipoConfig;
  },

  /**
   * Estado del reseteo de una secuencia: lo registrado en DIAN en sandbox (habilitación) y producción si es factura
   * electrónica, el ciclo, si el reseteo está permitido y el historial de reseteos (con nombre de quien reseteó).
   * Endpoint: GET /api/billing/facturacion-soporte-documento/{codigo}/estado-reseteo — `{ ok, data }`.
   * Errores: 400 código inválido, 404 tipo sin parametrización. Caché: no (lo recarga el hook tras cada cambio).
   * Hook: useEstadoReseteoSecuencia.
   */
  async estadoReseteo(codigo: string, signal?: AbortSignal): Promise<EstadoReseteoSecuencia> {
    const resp = await apiFetch(
      `/api/billing/facturacion-soporte-documento/${encodeURIComponent(codigo)}/estado-reseteo`,
      { method: 'GET', signal },
    );
    return mapearEstadoReseteo(resp?.data);
  },

  /**
   * Ambiente DIAN en que numera una secuencia de factura electrónica: 'HABILITACION' (sandbox), 'PRODUCCION' o null
   * (seguir la Configuración DIAN activa). No cambia el contador.
   * Endpoint: PUT /api/billing/facturacion-soporte-documento/{codigo}/ambiente-dian — body `{ ambiente }` → `{ ok, data: { codigo, ambienteDian } }`.
   * Errores: 400 código o ambiente inválido, 404 tipo sin parametrización. Caché: no. Hook: useEstadoReseteoSecuencia.
   */
  async asignarAmbienteDian(codigo: string, ambiente: 'HABILITACION' | 'PRODUCCION' | null): Promise<void> {
    await apiFetch(`/api/billing/facturacion-soporte-documento/${encodeURIComponent(codigo)}/ambiente-dian`, {
      method: 'PUT',
      body: { ambiente },
    });
  },

  /**
   * Auditoría general de reseteos de secuencias de venta, filtrable por tipo y paginada.
   * Endpoint: GET /api/billing/facturacion-soporte-documento/auditoria-reseteos?codigo=&page=&limit= — `{ ok, data: { items, total, page, limit } }`.
   * Errores: 400 parámetros inválidos. Caché: no. Hook: useAuditoriaReseteos.
   */
  async listarAuditoriaReseteos(
    filtro: { codigo?: string; page?: number; limit?: number },
    signal?: AbortSignal,
  ): Promise<PaginaAuditoriaReseteos> {
    const query = new URLSearchParams();
    if (filtro.codigo) query.set('codigo', filtro.codigo);
    query.set('page', String(Math.max(1, Math.floor(filtro.page ?? 1))));
    query.set('limit', String(Math.min(200, Math.max(1, Math.floor(filtro.limit ?? 50)))));
    const resp = await apiFetch(`/api/billing/facturacion-soporte-documento/auditoria-reseteos?${query.toString()}`, { method: 'GET', signal });
    return mapearAuditoriaReseteos(resp?.data);
  },

  async resetearTodosTiposConfig(): Promise<{
    total: number;
    reseteados: number;
    resultados: Array<{ codigo: string; nombre: string }>;
    errores: Array<{ codigo: string; msg: string }>;
  }> {
    const resp = await apiFetch('/api/billing/facturacion-soporte-documento/resetear-todos', {
      method: 'POST',
      body: { dominioSecuencia: 'VENTA' },
    });
    return resp?.data;
  },

  async recalcularTodosTiposConfig(): Promise<{
    total: number;
    recalculados: number;
    resultados: Array<{ codigo: string; nombre: string }>;
    errores: Array<{ codigo: string; msg: string }>;
  }> {
    const resp = await apiFetch('/api/billing/facturacion-soporte-documento/recalcular-todos', {
      method: 'POST',
      body: { dominioSecuencia: 'VENTA' },
    });
    return resp?.data;
  },
};

export default billingSecuencialService;
