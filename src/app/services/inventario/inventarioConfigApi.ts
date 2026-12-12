/**
 * Parametrización de inventario: valuación, moneda y TRM, estados de compra, productos, kardex y documentos soporte.
 */

import type {
  DocumentoSoporteTipoConfig,
  EstadoOrdenCompraConfig,
  HistorialCicloSecuencia,
  InventarioComprasConfig,
  InventarioConfig,
  InventarioKardexConfig,
  InventarioProductosConfig,
  InventarioTrmHistorico,
  InventarioTrmHistoricoPayload,
  MetodoValuacion,
  MetodosValuacionParametrizacion,
  MonedaCopOption,
  MonedaInventarioConfig,
  TipoEstadoInventarioDominio,
  TipoMovimientoEstadoRelacion,
} from './inventarioConfigTipos';
import { apiFetch } from '../api';

/** Operaciones de parametrización de inventario. */
export const inventarioConfigApi = {
  async obtenerConfig(): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config', { method: 'GET' });
    return resp?.data as InventarioConfig;
  },

  async obtenerMetodosValuacionOpciones(): Promise<MetodosValuacionParametrizacion> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion/opciones', { method: 'GET' });
    return resp?.data as MetodosValuacionParametrizacion;
  },

  async guardarMetodoValuacion(
    metodoValuacion: MetodoValuacion,
    params: { anioFiscal?: number | string | null } = {},
  ): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion', {
      method: 'PUT',
      body: {
        metodoValuacion,
        ...(params.anioFiscal != null && params.anioFiscal !== '' ? { anioFiscal: Number(params.anioFiscal) } : {}),
      },
    });
    return resp?.data as InventarioConfig;
  },

  /** @deprecated Preferir guardarMetodoValuacion (PUT). */
  async actualizarMetodoValuacion(metodoValuacion: MetodoValuacion): Promise<InventarioConfig> {
    return this.guardarMetodoValuacion(metodoValuacion);
  },

  async actualizarMonedaInventario(monedaInventario: MonedaInventarioConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/moneda', {
      method: 'PUT',
      body: monedaInventario,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTrmHistorico(): Promise<InventarioTrmHistorico[]> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTrmHistorico[];
  },

  async guardarTrmHistorico(payload: InventarioTrmHistoricoPayload): Promise<InventarioTrmHistorico> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventarioTrmHistorico;
  },

  async listarMonedasCop(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/monedas/seguridad/listar/monedas', { method: 'GET' });
    const rows = Array.isArray(resp?.monedas) ? resp.monedas : [];
    return rows as MonedaCopOption[];
  },

  async sincronizarMonedasInventory(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/inventario/config/monedas-inventory/sincronizar', { method: 'PUT' });
    const rows = Array.isArray(resp?.data?.monedas) ? resp.data.monedas : [];
    return rows as MonedaCopOption[];
  },

  async listarEstadosOrdenCompra(): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', { method: 'GET' });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarEstadosOrdenCompra(estados: EstadoOrdenCompraConfig[]): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async actualizarConfigCompras(compras: InventarioComprasConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/compras', {
      method: 'PUT',
      body: compras,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    options: { soloActivos?: boolean } = {},
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(
      `/api/inventario/config/tipos-estado/${dominio}?soloActivos=${options.soloActivos !== false}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    estados: EstadoOrdenCompraConfig[],
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado/${dominio}`, {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async listarEstadosTipoMovimiento(tipoMovimientoId: string): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, { method: 'GET' });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async guardarEstadosTipoMovimiento(
    tipoMovimientoId: string,
    relaciones: TipoMovimientoEstadoRelacion[],
  ): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, {
      method: 'PUT',
      body: { relaciones },
    });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async actualizarConfigProductos(productos: InventarioProductosConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/productos', {
      method: 'PUT',
      body: productos,
    });
    return resp?.data as InventarioConfig;
  },

  async actualizarConfigKardex(kardex: InventarioKardexConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/kardex', {
      method: 'PUT',
      body: kardex,
    });
    return resp?.data as InventarioConfig;
  },

  async listarDocumentosSoporte(): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', { method: 'GET' });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async guardarDocumentosSoporte(documentos: DocumentoSoporteTipoConfig[]): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', {
      method: 'PUT',
      body: { documentos },
    });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async cerrarCicloSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    cicloCerrado: number;
    cicloActual: number;
    consecutivoInicioCiclo: number;
    siguiente: number;
    siguienteFormateado: string;
    historial: HistorialCicloSecuencia;
    config: DocumentoSoporteTipoConfig | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/cerrar-ciclo', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      cicloCerrado: number;
      cicloActual: number;
      consecutivoInicioCiclo: number;
      siguiente: number;
      siguienteFormateado: string;
      historial: HistorialCicloSecuencia;
      config: DocumentoSoporteTipoConfig | null;
    };
  },

  async registrarEmisionesManualesVinculadas(payload: {
    codigo: string;
    desdeSecuencia?: number;
    hastaSecuencia?: number;
    reservarSiguiente?: boolean;
  }): Promise<{
    codigo: string;
    documentoSoporteConfigId: string;
    desde: number;
    hasta: number;
    creados: number;
    vinculados: number;
    ocupados: number;
    omitidos: number;
    registros: Array<{
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
      omitido?: boolean;
    }>;
    reservaSiguiente: {
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
    } | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/registrar-emision-manual', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as {
      codigo: string;
      documentoSoporteConfigId: string;
      desde: number;
      hasta: number;
      creados: number;
      vinculados: number;
      ocupados: number;
      omitidos: number;
      registros: Array<{
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
        omitido?: boolean;
      }>;
      reservaSiguiente: {
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
      } | null;
    };
  },

  async sincronizarSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    prefijo: string;
    padding: number;
    maxUsado: number;
    siguiente: number;
    siguienteFormateado: string;
    recepcionesConsultadas: string;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/sincronizar-secuencia', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      prefijo: string;
      padding: number;
      maxUsado: number;
      siguiente: number;
      siguienteFormateado: string;
      recepcionesConsultadas: string;
    };
  },
};
