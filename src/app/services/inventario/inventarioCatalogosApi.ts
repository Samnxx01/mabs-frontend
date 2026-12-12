/**
 * Catálogos: tipos de movimiento, unidades de medida, tipos y causales de ajuste.
 */

import type {
  InventarioApiResult,
  InventarioCausalAjuste,
  InventarioTipoAjuste,
  InventarioTipoMovimiento,
  InventarioTipoUnidadMedida,
  InventarioUnidadMedida,
  TipoAjuste,
} from './inventarioCatalogosTipos';
import { apiFetch } from '../api';
import { buildQuery } from './inventarioApiComun';
import type { ApiResponsePayload } from '@/app/utils/apiErrorMessage';

/** Operaciones de los catálogos de inventario. */
export const inventarioCatalogosApi = {
  /**
   * Endpoint: GET /api/inventario/tipos-movimiento
   * Parámetros: naturaleza opcional (query)
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTiposMovimiento(params: { naturaleza?: 'ENTRADA' | 'SALIDA' } = {}): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-movimiento/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario, hooks/inventario/useCausalAjusteForm, hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarTiposMovimientoAdmin(): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-movimiento
   * Parámetros: codigo, nombre, naturaleza, descripcion, estado
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoMovimiento(payload: Omit<InventarioTipoMovimiento, '_id'>): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: PUT /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarTipoMovimiento(
    id: string,
    payload: Partial<Omit<InventarioTipoMovimiento, '_id'>>
  ): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: DELETE /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarTipoMovimiento(id: string): Promise<void> {
    await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useGestionProductos
   */
  async listarUnidadesMedida(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida/admin
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarUnidadesMedidaAdmin(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-unidad-medida/admin (usa la variante de administración)
   * Parámetros: ninguno
   * Respuesta: InventarioTipoUnidadMedida[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarTiposUnidadMedida(): Promise<InventarioTipoUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoUnidadMedida[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-unidad-medida
   * Parámetros: codigo, nombre, descripcion
   * Respuesta: InventarioTipoUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoUnidadMedida(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoUnidadMedida> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoUnidadMedida;
  },

  /**
   * Endpoint: POST /api/inventario/unidades-medida
   * Parámetros: unidad sin _id
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearUnidadMedida(payload: Omit<InventarioUnidadMedida, '_id'>): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: PUT /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (guardar e inactivar)
   */
  async actualizarUnidadMedida(
    id: string,
    payload: Partial<Omit<InventarioUnidadMedida, '_id'>>
  ): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: DELETE /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarUnidadMedida(id: string): Promise<void> {
    await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (solo activos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: solo listarTodosTiposAjuste
   */
  async listarTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (activos e inactivos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteSelect, hooks/inventario/useTiposAjusteCatalogo, components/InventarioAjustesTab (llamada directa, pendiente de mover)
   */
  async listarTiposAjusteAdmin(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos y GET /api/inventario/ajustes/tipos/admin en paralelo
   * Parámetros: ninguno
   * Respuesta: unión por código ordenada por nombre; solo falla si fallan ambas
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTodosTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resultados = await Promise.allSettled([
      this.listarTiposAjuste(),
      this.listarTiposAjusteAdmin(),
    ]);
    const exitosos = resultados
      .filter((resultado): resultado is PromiseFulfilledResult<InventarioTipoAjuste[]> =>
        resultado.status === 'fulfilled')
      .flatMap((resultado) => resultado.value);

    if (exitosos.length === 0) {
      const rechazado = resultados.find(
        (resultado): resultado is PromiseRejectedResult => resultado.status === 'rejected',
      );
      throw rechazado?.reason ?? new Error('No se pudieron cargar los tipos de ajuste.');
    }

    const porCodigo = new Map<string, InventarioTipoAjuste>();
    for (const tipo of exitosos) {
      const codigo = String(tipo?.codigo || '').trim().toUpperCase();
      if (!codigo) continue;
      porCodigo.set(codigo, { ...porCodigo.get(codigo), ...tipo, codigo });
    }
    return [...porCodigo.values()].sort((a, b) =>
      String(a.nombre || a.codigo).localeCompare(String(b.nombre || b.codigo), 'es'),
    );
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/tipos
   * Parámetros: codigo, nombre, direccion, descripcion, estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async crearTipoAjuste(payload: {
    codigo?: string;
    nombre: string;
    direccion: TipoAjuste;
    descripcion?: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async actualizarTipoAjuste(
    codigo: string,
    payload: {
      nombre?: string;
      direccion?: TipoAjuste;
      descripcion?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTiposAjusteCatalogo
   */
  async eliminarTipoAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (solo activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteSelect, hooks/useInventario, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjuste(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales/admin
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjusteAdmin(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/causales
   * Parámetros: codigo, nombre, descripcion, tipoMovimientoId (obligatorio), estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async crearCausalAjuste(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
    /** Tipo de movimiento de kardex de la causal; el backend lo exige al crear. */
    tipoMovimientoId: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async actualizarCausalAjuste(
    codigo: string,
    payload: {
      nombre?: string;
      descripcion?: string;
      tipoMovimientoId?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo
   */
  async eliminarCausalAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },
};
