import { type PedidoEstadoCatalogo } from '@/app/services/carritoService';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

export { ESTADOS_AUDITORIA_PRODUCTO } from '@/app/services/pagos/conciliacionPago';

/** Tipos, constantes y utilidades de PedidosAprobadosCarrito, separados del componente y de su hook. */
export interface PedidosHelpButtonProps {
  actionId: string;
  id: string;
  title: string;
  description: string;
  items: string[];
  align?: 'start' | 'center' | 'end';
}


export const formatCOP = (value: number): string =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(value);


export const formatFecha = (value: string | null | undefined): string =>
  value ? formatearFechaHoraColombia(value) : '—';


export const formatPorcentaje = (value: number | null | undefined): string =>
  value == null ? '—' : `${value.toFixed(2)} %`;


export type EstadoPedidoForm = Omit<PedidoEstadoCatalogo, 'createdAt' | 'updatedAt'>;

export const ESTADO_FORM_VACIO: EstadoPedidoForm = {
  id: null,
  codigo: '',
  nombre: '',
  descripcion: '',
  orden: 10,
  color: '#64748B',
  esInicial: false,
  esFinal: false,
  activo: true,
};
