import { apiFetch } from './api';

export type EstadoCobro = 'SOLICITADO' | 'PAGADO' | 'RECHAZADO';
export type CobroComision = {
  id: string; estado: EstadoCobro; monto: number; fecha: string;
  resueltoEn: string | null; referenciaPago: string | null; motivoRechazo: string | null;
};
export type MotivoSinCobro = 'DESHABILITADO' | 'EN_REVISION' | 'MONTO_INSUFICIENTE' | 'SIN_PERFIL' | 'SIN_CUENTA';
/** Montos en pesos. `disponible` no incluye lo pagado ni lo reservado por un cobro en revisión. */
export type ResumenCobro = {
  habilitado: boolean; montoMinimo: number | null; disponible: number; puedeCobrar: boolean; motivo: MotivoSinCobro | null; faltante: number;
  cuenta: { banco: string; tipoCuenta: string | null; numero: string } | null; cobros: CobroComision[];
};
const PROPIO = '/api/membresia/seguridad/mi-membresia/cobro-comisiones';
export const consultarCobroComisiones = async (): Promise<ResumenCobro> => apiFetch(PROPIO, { method: 'GET', cache: 'no-store' });
export const solicitarCobroComisiones = async (): Promise<{ solicitado: boolean; monto: number }> => apiFetch(PROPIO, { method: 'POST' });

export type ParametroCobro = { activo: boolean; montoMinimo: number };
export type CobroRecibido = CobroComision & {
  correo: string; comisiones: number;
  cuenta: { banco: string; tipoCuenta: string | null; numeroCuenta: string; titular: string; tipoDocumento: string | null; numeroDocumento: string };
};
export type ListaCobros = {
  parametro: ParametroCobro | null; estado: EstadoCobro; pendientes: number; total: number; pagina: number; paginas: number; filas: CobroRecibido[];
};
const ADMIN = '/api/membresia/seguridad/parametrizacion/cobro-comisiones';
export const consultarCobrosRecibidos = async (estado: EstadoCobro, pagina: number): Promise<ListaCobros> =>
  apiFetch(`${ADMIN}?estado=${estado}&pagina=${pagina}`, { method: 'GET', cache: 'no-store' });
export const guardarParametroCobro = (body: ParametroCobro) => apiFetch(ADMIN, { method: 'PUT', body });
export const confirmarPagoCobro = (id: string, referenciaPago: string) =>
  apiFetch(`${ADMIN}/${encodeURIComponent(id)}/pagar`, { method: 'POST', body: { referenciaPago } });
export const rechazarCobro = (id: string, motivo: string) =>
  apiFetch(`${ADMIN}/${encodeURIComponent(id)}/rechazar`, { method: 'POST', body: { motivo } });
