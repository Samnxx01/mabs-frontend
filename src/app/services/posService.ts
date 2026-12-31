import { apiFetch } from './api';
import { cabeceraTenantObjetivoCajas } from './cajasTenantObjetivo';
import type { ReglaAperturaPos } from './pos/reglaAperturaPos';

export type PosMedioPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'OTRO';

export interface PosCaja {
  _id: string;
  codigo: string;
  nombre: string;
  bodega: string;
  estado: 'ACTIVA' | 'INACTIVA';
  turnoActualId: string | null;
}

export interface PosTurnoTotales {
  cantidadVentas: number;
  ventas: number;
  efectivo: number;
  tarjeta: number;
  transferencia: number;
  otros: number;
}

export interface PosTurno {
  _id: string;
  cajaId: string;
  cajeroId: string;
  estado: 'ABIERTO' | 'CERRADO';
  apertura: { fecha: string; baseEfectivo: number };
  totales: PosTurnoTotales;
  /** Arqueo ciego o rol sin consulta: el backend no envía el efectivo esperado ni la diferencia. */
  saldoOculto?: boolean;
  cierre?: {
    fecha: string | null;
    efectivoEsperado: number | null;
    efectivoContado: number | null;
    diferencia: number | null;
    hashCierre: string | null;
  };
}

export interface PosProductoBusqueda {
  productId: string;
  sku: string;
  codigoBarras: string | null;
  nombre: string;
  precio: number;
  moneda: string;
  stockDisponible: number;
  bodega: string;
}

export interface PosVentaItemInput {
  sku: string;
  cantidad: number;
  precioUnitario: number;
  taxRate?: number;
}

export interface PosPagoInput {
  medio: PosMedioPago;
  valor: number;
  referencia?: string;
}

export interface PosVentaInput {
  turnoId: string;
  items: PosVentaItemInput[];
  pagos: PosPagoInput[];
  customer?: { nit: string; name: string; documentType?: string } | null;
  terceroId?: string | null;
  /** Solo para ventas encoladas offline (cola de sincronización). */
  offline?: { clientSaleId: string; creadoOffline: string };
}

export interface PosVenta {
  _id: string;
  consecutivo: number;
  turnoId: string;
  items: Array<PosVentaItemInput & { descripcion: string; lineTotal: number }>;
  pagos: PosPagoInput[];
  subtotal: number;
  impuestos: number;
  total: number;
  recibido: number;
  cambio: number;
  invoiceNumber: string;
  cufe: string;
  hashTransaccion: string;
  createdAt: string;
}

export interface PosVentaResultado {
  venta: PosVenta;
  /** true si el servidor ya tenía esta Idempotency-Key y devolvió la venta original. */
  duplicada: boolean;
}

/**
 * El backend camufla los ids: en las respuestas `_id` llega como `iud` (id público). Cajas y turnos se usan por `_id`
 * en todo el POS, así que se normalizan aquí; el backend traduce el id público de vuelta en rutas y body.
 * EN: Responses expose `iud` instead of `_id`; normalize POS registers and shifts.
 */
const conId = <T extends { _id?: string }>(fila: T): T => {
  const crudo = fila as T & { iud?: string };
  return { ...fila, _id: String(crudo._id ?? crudo.iud ?? '') };
};
const conIdONulo = <T extends { _id?: string }>(fila: T | null | undefined): T | null => (fila ? conId(fila) : null);

interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
}

const qs = (params: Record<string, string | null | undefined>): string => {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) sp.set(k, v); });
  const s = sp.toString();
  return s ? `?${s}` : '';
};

/** Clave de idempotencia: generarla UNA vez por venta y reutilizarla en cada reintento. */
export const nuevaIdempotencyKey = (): string =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `pos-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export const posService = {
  /** Regla de base inicial que rige para el usuario en la caja (solo lectura; la exige el backend al abrir turno). */
  async reglasApertura(cajaId: string): Promise<ReglaAperturaPos> {
    const r: ApiEnvelope<ReglaAperturaPos> = await apiFetch(`/api/pos/cajas/${encodeURIComponent(cajaId)}/reglas-apertura`, { method: 'GET' });
    return r.data;
  },

  async listarCajas(): Promise<PosCaja[]> {
    const r: ApiEnvelope<PosCaja[]> = await apiFetch('/api/pos/cajas', { method: 'GET' });
    return (r.data ?? []).map(conId);
  },

  /** Alta de caja: la sucursal es obligatoria y la bodega debe estar relacionada con ella (validado en backend). */
  async crearCaja(body: { codigo: string; nombre: string; bodegaId: string; sucursalCodigo: string }): Promise<PosCaja> {
    const r: ApiEnvelope<PosCaja> = await apiFetch('/api/pos/cajas', { method: 'POST', body, headers: cabeceraTenantObjetivoCajas() });
    return conId(r.data);
  },

  async miTurno(): Promise<PosTurno | null> {
    const r: ApiEnvelope<PosTurno | null> = await apiFetch('/api/pos/turnos/mi-turno', { method: 'GET' });
    return conIdONulo(r.data);
  },

  async obtenerTurno(id: string): Promise<PosTurno> {
    const r: ApiEnvelope<PosTurno> = await apiFetch(`/api/pos/turnos/${id}`, { method: 'GET' });
    return conId(r.data);
  },

  async abrirTurno(body: { cajaId: string; baseEfectivo: number }): Promise<PosTurno> {
    const r: ApiEnvelope<PosTurno> = await apiFetch('/api/pos/turnos/abrir', { method: 'POST', body });
    return conId(r.data);
  },

  async cerrarTurno(id: string, body: { efectivoContado: number; observacion?: string }): Promise<PosTurno> {
    const r: ApiEnvelope<PosTurno> = await apiFetch(`/api/pos/turnos/${id}/cerrar`, { method: 'POST', body });
    return conId(r.data);
  },

  async buscarProducto(q: string, cajaId: string): Promise<PosProductoBusqueda> {
    const r: ApiEnvelope<PosProductoBusqueda> = await apiFetch(
      `/api/pos/productos/buscar${qs({ q, cajaId })}`,
      { method: 'GET' },
    );
    return r.data;
  },

  async registrarVenta(body: PosVentaInput, idempotencyKey: string): Promise<PosVentaResultado> {
    const r: ApiEnvelope<PosVentaResultado> = await apiFetch('/api/pos/ventas', {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return r.data;
  },

  /** GET /api/pos/ventas?turnoId&page&limit — una página de ventas del turno con el total. */
  async listarVentasPaginado(turnoId: string, page: number, limit: number): Promise<{ data: PosVenta[]; total: number }> {
    const r: ApiEnvelope<{ filas: PosVenta[]; total: number }> = await apiFetch(`/api/pos/ventas${qs({ turnoId })}&page=${page}&limit=${limit}`, { method: 'GET' });
    return { data: r.data?.filas ?? [], total: Number(r.data?.total ?? 0) };
  },

  async listarVentas(turnoId: string): Promise<PosVenta[]> {
    const r: ApiEnvelope<PosVenta[]> = await apiFetch(`/api/pos/ventas${qs({ turnoId })}`, { method: 'GET' });
    return r.data;
  },
};

export default posService;
