/**
 * Utilidades puras del seguimiento de pedidos del cliente: formatos, ruta de estados y clasificación.
 */
import type carritoService from '@/app/services/carritoService';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

/** Pedido del cliente tal como lo entrega el servicio. */
export type MiPedido = Awaited<ReturnType<typeof carritoService.listarMisPedidos>>['data'][number];

/** Importe en la moneda del pedido (COP por defecto), sin decimales obligatorios. */
export const formatMonedaPedido = (value: number, moneda: string): string => new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: moneda || 'COP',
  minimumFractionDigits: 0,
}).format(value || 0);

/** Fecha y hora de Colombia, o «Sin fecha». */
export const formatFechaPedido = (value?: string | null): string => value
  ? formatearFechaHoraColombia(value)
  : 'Sin fecha';

/** Estados activos de la ruta, en orden. */
export const rutaEstadosActivos = (pedido: MiPedido) => [...(pedido.seguimiento?.rutaEstados || [])]
  .filter((estado) => estado.activo)
  .sort((a, b) => a.orden - b.orden);

/** Historial con el evento más reciente primero. */
export const historialReciente = (pedido: MiPedido) => [...(pedido.seguimiento?.historial || [])].reverse();

/** Separa los pedidos en curso de los finalizados. */
export const clasificarPedidos = (pedidos: MiPedido[]) => ({
  activos: pedidos.filter((pedido) => pedido.seguimiento?.activo),
  finalizados: pedidos.filter((pedido) => !pedido.seguimiento?.activo),
});
