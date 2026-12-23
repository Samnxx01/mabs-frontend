import { apiFetch } from '@/app/services/api';
import type { AlcanceFormulario } from '@/app/services/alcanceFormularioService';

/** Código del tipo parametrizado (catálogo `/config/reglas-ventas/tipos`). */
export type TipoReglaVenta = string;

export type ComportamientoTipoReglaVenta =
  | 'LIMITE_CANTIDAD'
  | 'DESCUENTO_PORCENTAJE'
  | 'DESCUENTO_FIJO';

export interface TipoReglaVentaCatalogo extends AlcanceFormulario {
  editable?: boolean;
  iud?: string;
  _id?: string;
  tenantId?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  comportamiento: ComportamientoTipoReglaVenta;
  orden: number;
  estado: boolean;
  esSistema?: boolean;
}

export interface ReglaVenta extends AlcanceFormulario {
  eliminable?: boolean;
  /** Edición autorizada por propiedad, cesión vigente o DIOS raíz. */
  editable?: boolean;
  iud?: string;
  _id?: string;
  tenantId?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipo: TipoReglaVenta;
  valor: number;
  aplicaEnCarrito?: boolean;
  categoriasAplicacion?: string[];
  orden: number;
  estado: boolean;
  esSistema?: boolean;
}

export interface ReglaVentaPayload extends AlcanceFormulario {
  /** Propietario de la fila editada; el servidor valida su pertenencia al alcance. */
  tenantId?: string;
  codigo?: string;
  nombre: string;
  descripcion?: string;
  tipo: TipoReglaVenta;
  valor: number;
  aplicaEnCarrito?: boolean;
  categoriasAplicacion?: string[];
  orden?: number;
  estado?: boolean;
}

type ApiResponsePayload<T> = { ok?: boolean; data?: T; msg?: string; total?: number };

export type ReglaVentaApiResult<T> = { data: T; msg?: string };

const reglasVentasService = {
  async listarTiposActivos(): Promise<TipoReglaVentaCatalogo[]> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas/tipos', { method: 'GET' });
    return (resp?.data ?? []) as TipoReglaVentaCatalogo[];
  },

  async listarTiposAdmin(): Promise<TipoReglaVentaCatalogo[]> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas/tipos/admin', { method: 'GET' });
    return (resp?.data ?? []) as TipoReglaVentaCatalogo[];
  },

  async crearTipo(payload: {
    tenantPropietarioId?: string;
    tenantIds?: string[];
    codigo?: string;
    nombre: string;
    descripcion?: string;
    comportamiento: ComportamientoTipoReglaVenta;
    orden?: number;
    estado?: boolean;
  }): Promise<ReglaVentaApiResult<TipoReglaVentaCatalogo>> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas/tipos', {
      method: 'POST',
      body: payload,
    }) as ApiResponsePayload<TipoReglaVentaCatalogo>;
    return { data: resp.data as TipoReglaVentaCatalogo, msg: resp.msg };
  },

  async actualizarTipo(
    codigo: string,
    payload: {
      tenantId?: string;
      tenantPropietarioId?: string;
      tenantIds?: string[];
      nombre?: string;
      descripcion?: string;
      comportamiento?: ComportamientoTipoReglaVenta;
      orden?: number;
      estado?: boolean;
    },
  ): Promise<ReglaVentaApiResult<TipoReglaVentaCatalogo>> {
    const resp = await apiFetch(`/api/inventario/config/reglas-ventas/tipos/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<TipoReglaVentaCatalogo>;
    return { data: resp.data as TipoReglaVentaCatalogo, msg: resp.msg };
  },

  async eliminarTipo(codigo: string): Promise<ReglaVentaApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/config/reglas-ventas/tipos/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  async listarActivas(): Promise<ReglaVenta[]> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas', { method: 'GET' });
    return (resp?.data ?? []) as ReglaVenta[];
  },

  async listarAdmin(): Promise<ReglaVenta[]> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas/admin', { method: 'GET' });
    return (resp?.data ?? []) as ReglaVenta[];
  },

  async crear(payload: ReglaVentaPayload): Promise<ReglaVenta> {
    const resp = await apiFetch('/api/inventario/config/reglas-ventas', {
      method: 'POST',
      body: payload,
    }) as ApiResponsePayload<ReglaVenta>;
    return resp.data as ReglaVenta;
  },

  async actualizar(codigo: string, payload: Partial<ReglaVentaPayload>): Promise<ReglaVenta> {
    const resp = await apiFetch(`/api/inventario/config/reglas-ventas/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<ReglaVenta>;
    return resp.data as ReglaVenta;
  },

  async eliminar(codigo: string): Promise<void> {
    await apiFetch(`/api/inventario/config/reglas-ventas/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    });
  },
};

export default reglasVentasService;

export const etiquetaComportamientoTipoReglaVenta = (
  comportamiento: ComportamientoTipoReglaVenta,
): string => {
  if (comportamiento === 'LIMITE_CANTIDAD') return 'Limite de cantidad';
  if (comportamiento === 'DESCUENTO_PORCENTAJE') return 'Calculo de porcentaje';
  return 'Descuento fijo';
};

export const etiquetaTipoReglaVenta = (
  tipo: TipoReglaVenta,
  tipos: TipoReglaVentaCatalogo[] = [],
): string => tipos.find((item) => item.codigo === tipo)?.nombre ?? tipo;

/** Estado del tipo (catálogo) que usa una regla: ausente en el listado significa inactivo o no compartido con el tenant. */
export type EstadoTipoReglaVenta = 'ACTIVO' | 'INACTIVO' | 'NO_DISPONIBLE';

/** Estado visible de una regla y del tipo del que depende su cálculo. */
export interface EstadoReglaVenta {
  reglaActiva: boolean;
  reglaTexto: string;
  tipoEstado: EstadoTipoReglaVenta;
  tipoTexto: string;
  /** Falso cuando el carrito rechazaría el precio por regla inactiva o tipo sin configuración activa. */
  utilizable: boolean;
}

/**
 * Resume el estado de una regla de venta y de su tipo. Función pura: no consulta ni modifica nada.
 * @param regla Regla del catálogo (solo se lee `tipo` y `estado`).
 * @param tipos Tipos disponibles en la sesión; si el código no está, se informa como no disponible.
 * @returns Estados y textos listos para mostrar.
 */
export const estadoReglaVenta = (
  regla: Pick<ReglaVenta, 'tipo' | 'estado'>,
  tipos: TipoReglaVentaCatalogo[] = [],
): EstadoReglaVenta => {
  const codigo = String(regla.tipo || '').trim().toUpperCase();
  const tipo = tipos.find((item) => String(item.codigo || '').trim().toUpperCase() === codigo);
  const reglaActiva = regla.estado !== false;
  const tipoEstado: EstadoTipoReglaVenta = !tipo ? 'NO_DISPONIBLE' : tipo.estado === false ? 'INACTIVO' : 'ACTIVO';
  const tipoTexto = tipoEstado === 'ACTIVO' ? 'Tipo activo'
    : tipoEstado === 'INACTIVO' ? 'Tipo inactivo' : 'Tipo no disponible';
  return {
    reglaActiva,
    reglaTexto: reglaActiva ? 'Regla activa' : 'Regla inactiva',
    tipoEstado,
    tipoTexto,
    utilizable: reglaActiva && tipoEstado === 'ACTIVO',
  };
};

/** Texto en el catalogo global: el valor se define por producto. */
export const resumenValorReglaVentaCatalogo = (
  regla: Pick<ReglaVenta, 'tipo'>,
  tipos: TipoReglaVentaCatalogo[] = [],
): string => {
  const comportamiento = resolverComportamientoDesdeReglaVenta(regla, tipos);
  if (comportamiento === 'LIMITE_CANTIDAD') return 'Cantidad max. por producto';
  if (comportamiento === 'DESCUENTO_PORCENTAJE') return 'Calculo de porcentaje por producto';
  if (comportamiento === 'DESCUENTO_FIJO') return 'Monto por producto';
  return 'Valor por producto';
};

export const resumenValorReglaVenta = (
  regla: ReglaVenta,
  tipos: TipoReglaVentaCatalogo[] = [],
): string => {
  const comportamiento = tipos.find((item) => item.codigo === regla.tipo)?.comportamiento;
  if (comportamiento === 'LIMITE_CANTIDAD') return `${Number(regla.valor || 0)} uds`;
  if (comportamiento === 'DESCUENTO_PORCENTAJE') return `${Number(regla.valor || 0)}%`;
  if (comportamiento === 'DESCUENTO_FIJO') {
    return `$${Number(regla.valor || 0).toLocaleString('es-CO')}`;
  }
  if (regla.tipo === 'CANTIDAD_MAXIMA') return `${Number(regla.valor || 0)} uds`;
  if (regla.tipo === 'PORCENTAJE') return `${Number(regla.valor || 0)}%`;
  return `$${Number(regla.valor || 0).toLocaleString('es-CO')}`;
};

export const placeholderValorPorComportamiento = (
  comportamiento?: ComportamientoTipoReglaVenta | null,
): string => {
  if (comportamiento === 'LIMITE_CANTIDAD') return 'Ej: 10 unidades';
  if (comportamiento === 'DESCUENTO_PORCENTAJE') return 'Ej: 15 (%)';
  if (comportamiento === 'DESCUENTO_FIJO') return 'Ej: 5000 (COP por unidad)';
  return 'Valor segun tipo';
};

export const resolverComportamientoDesdeReglaVenta = (
  regla: Pick<ReglaVenta, 'tipo'>,
  tipos: TipoReglaVentaCatalogo[] = [],
): ComportamientoTipoReglaVenta | null => {
  const tipoCodigo = String(regla.tipo || '').trim().toUpperCase();
  const catalogo = tipos.find((item) => item.codigo === tipoCodigo);
  if (catalogo?.comportamiento) return catalogo.comportamiento;
  if (tipoCodigo === 'CANTIDAD_MAXIMA') return 'LIMITE_CANTIDAD';
  if (tipoCodigo === 'PORCENTAJE' || tipoCodigo === 'PORCENTAJE_CALCULO') return 'DESCUENTO_PORCENTAJE';
  if (tipoCodigo === 'FIJO') return 'DESCUENTO_FIJO';
  return null;
};

export const reglaVentaPermiteValorEnProducto = (
  comportamiento?: ComportamientoTipoReglaVenta | null,
): boolean =>
  comportamiento === 'LIMITE_CANTIDAD'
  || comportamiento === 'DESCUENTO_PORCENTAJE'
  || comportamiento === 'DESCUENTO_FIJO';

export const etiquetaCampoValorReglaVentaProducto = (
  comportamiento?: ComportamientoTipoReglaVenta | null,
): string => {
  if (comportamiento === 'LIMITE_CANTIDAD') return 'Cantidad max.';
  if (comportamiento === 'DESCUENTO_PORCENTAJE') return 'Calculo de porcentaje';
  if (comportamiento === 'DESCUENTO_FIJO') return 'Descuento fijo (COP)';
  return 'Valor';
};

export const normalizarValorReglaVentaProducto = (
  comportamiento: ComportamientoTipoReglaVenta | null,
  raw: number,
): number | null => {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  if (comportamiento === 'LIMITE_CANTIDAD') {
    const entero = Math.floor(num);
    return entero >= 1 ? entero : null;
  }
  if (comportamiento === 'DESCUENTO_PORCENTAJE') {
    return Math.min(100, Math.max(0, num));
  }
  if (comportamiento === 'DESCUENTO_FIJO') {
    return Math.max(0, Math.round(num));
  }
  return null;
};
