import { apiFetch } from '@/app/services/api';

export type EstadoRenovacion = 'APROBADA' | 'PENDIENTE' | 'CANCELADA' | 'TODAS';
export type RenovacionCliente = {
  referencia: string; nombre: string; correo: string; plan: string; valor: number; moneda: string;
  estado: Exclude<EstadoRenovacion, 'TODAS'>; fechaPago: string | null; vencimientoAnterior: string | null;
  nuevoVencimiento: string | null; vencimientoActual: string | null; activa: boolean; renovaciones: number; ajustable: boolean;
};
/** Se envía una fecha de caducidad o un tipo de pago, nunca los dos. */
export type AjusteVigencia = { referencia: string; motivo: string } & ({ fechaVencimiento: string } | { tipoPagoCodigo: string; desde: 'PAGO' | 'HOY' });
export type RenovacionesClientes = {
  total: number; clientes: number; pagina: number; paginas: number;
  recaudado: { moneda: string; valor: number }[]; filas: RenovacionCliente[];
};

/** GET /api/membresia/seguridad/auditoria/renovaciones — clientes que renovaron; solo lectura. */
export const listarRenovacionesClientes = (filtro: { estado: EstadoRenovacion; busqueda: string; pagina: number }) => {
  const query = new URLSearchParams({ estado: filtro.estado, pagina: String(filtro.pagina) });
  if (filtro.busqueda) query.set('q', filtro.busqueda);
  return apiFetch(`/api/membresia/seguridad/auditoria/renovaciones?${query}`, { method: 'GET' }) as Promise<RenovacionesClientes>;
};

/** PUT /api/membresia/seguridad/auditoria/renovaciones/vigencia — corrige la vigencia; el pago no cambia. */
export const ajustarVigenciaRenovacion = (ajuste: AjusteVigencia) =>
  apiFetch('/api/membresia/seguridad/auditoria/renovaciones/vigencia', { method: 'PUT', body: ajuste }) as Promise<{ fechaVencimiento: string; activa: boolean }>;
