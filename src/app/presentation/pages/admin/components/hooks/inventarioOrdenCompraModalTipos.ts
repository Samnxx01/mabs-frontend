import { type BodegaInventario, type InventarioOrdenCompra, type InventarioProveedor } from '@/app/services/inventarioService';
import { type BackendProducto } from '@/app/services/productosService';
import { type BaseCalculoRegla } from '@/app/services/reglasContablesService';
import { type ActionId } from '@/app/presentation/actions';

/** Tipos, constantes y utilidades de InventarioOrdenCompraModal, separados del componente y de su hook. */
export const moneyCo = (n: number): string =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

/**
 * Traducción accionable de `motivo` de `resolverTarifaAplicable` (backend). Espeja el mapa
 * `MENSAJE_SIN_REGLA_IMPUESTO` de `inventarioComprasOrdenService`: el backend bloquea la orden con
 * estos mismos casos, así que conviene que el usuario los vea antes de intentar guardar.
 */

export const MOTIVO_SIN_REGLA: Record<string, string> = {
  SIN_REGLAS_TRIBUTO_AMBITO:
    'No hay ninguna regla contable de IVA activa para el ámbito de compras. Parametrízala en Reglas contables.',
  PROVEEDOR_NO_DISPONIBLE: 'El proveedor no existe o está inactivo.',
  PROVEEDOR_NO_APLICA_IVA:
    'El proveedor no está marcado como responsable de IVA. Edítalo y activa «Aplica IVA».',
  PROVEEDOR_NO_CUMPLE_REGLA:
    'El proveedor no cumple ninguna regla contable de IVA de compras. Revisa la asignación regla ↔ proveedor y sus responsabilidades DIAN.',
  PROVEEDOR_NO_INFORMADO: 'Selecciona el proveedor para resolver la regla contable de IVA.',
};


export const mensajeMotivoSinRegla = (motivo: string | null): string =>
  MOTIVO_SIN_REGLA[String(motivo || '').trim().toUpperCase()]
  || 'No se pudo resolver la regla contable de IVA aplicable a la compra.';


export type LineId = string;


export type OcLineDraft = {
  id: LineId;
  sku: string;
  /** Referencia al catálogo de productos; se resuelve al elegir el SKU. */
  productoId: string;
  nombreProducto: string;
  cantidad: string;
  precioUnitario: string;
  descuento: string;
  impuestoPorcentaje: string;
  /** Código de la regla contable usada para autocompletar el % de impuesto; null si fue editado a mano. */
  codigoReglaImpuesto: string | null;
  baseCalculoImpuesto: BaseCalculoRegla | null;
  montoFijoImpuesto: number;
  motivoReglaImpuesto: string | null;
  /** true si la última resolución de tarifa (por SKU) no encontró regla específica por producto o categoría. */
  bodega: string;
};


export const newLineId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `l-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;


export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Subtotal comercial visible: cantidad por precio, sin impuesto ni descuento. */

export const calcSubtotalLinea = (line: OcLineDraft): number =>
  round2((Number(line.cantidad) || 0) * (Number(line.precioUnitario) || 0));


/**
 * Tope visible del descuento: nunca supera el bruto de la línea (misma regla del backend).
 * Devuelve el bruto y el valor ajustado, o `ajustado: null` si lo digitado se puede dejar igual.
 */
export const topeDescuentoLinea = (
  cantidad: unknown,
  precioUnitario: unknown,
  valorDigitado: unknown,
): { bruto: number; ajustado: string | null } => {
  const bruto = round2((Number(cantidad) || 0) * (Number(precioUnitario) || 0));
  const digitado = Number(valorDigitado) || 0;
  return { bruto, ajustado: bruto > 0 && digitado > bruto ? String(Math.floor(bruto)) : null };
};


export const calcImpuestoLinea = (line: OcLineDraft): number => {
  const bruto = calcSubtotalLinea(line);
  const descuento = Math.min(bruto, Math.max(0, Number(line.descuento) || 0));
  const subtotalComercial = Math.max(0, round2(bruto - descuento));
  const baseCalculo = line.baseCalculoImpuesto || 'SUBTOTAL_COMERCIAL';
  const base = baseCalculo === 'COSTO'
    ? bruto
    : baseCalculo === 'IMPUESTO' || baseCalculo === 'VALOR_IVA'
      ? 0
      : subtotalComercial;
  const taxPercent = Number(line.impuestoPorcentaje) || 0;
  return round2((taxPercent > 0 ? base * (taxPercent / 100) : 0) + (line.montoFijoImpuesto || 0));
};


export const calcTotalLinea = (line: OcLineDraft): number => {
  const subtotal = calcSubtotalLinea(line);
  const descuento = Math.min(subtotal, Math.max(0, Number(line.descuento) || 0));
  return Math.max(0, round2(subtotal + calcImpuestoLinea(line) - descuento));
};


export const getProveedorId = (proveedor: InventarioProveedor): string =>
  String(proveedor._id || proveedor.iud || '').trim();


export type InventarioOrdenCompraModalProps = {
  open: boolean;
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  proveedores: InventarioProveedor[];
  bodegas: BodegaInventario[];
  productos: BackendProducto[];
  onCreated: (orden?: InventarioOrdenCompra) => void | Promise<void>;
  /** Si viene definida, el modal opera en modo edición (PUT). */
  ordenEdicion?: InventarioOrdenCompra | null;
  showTrigger?: boolean;
  triggerClassName?: string;
  triggerActionId?: ActionId;
  /** Al pulsar «Nueva orden» desde el trigger (limpia modo edición). */
  onAntesNuevaOrden?: () => void;
  recepcionAutomatica?: boolean;
  /** Códigos de ámbito cuyas reglas de impuesto aplican a la OC (config compras.ambitosReglaImpuesto). */
  ambitosReglaImpuesto?: string[];
};
