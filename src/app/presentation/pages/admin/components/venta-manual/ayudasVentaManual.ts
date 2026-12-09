/** Textos de ayuda de la factura manual: un flujo por módulo del formulario. */
export type ModuloVentaManual = 'general' | 'cliente' | 'productos' | 'pipelineB' | 'pago';

export const AYUDAS_VENTA_MANUAL: Record<ModuloVentaManual, { title: string; description: string; details: string[] }> = {
  general: {
    title: 'Flujo de la factura manual',
    description: 'Completa los módulos en orden; el método de pago se define al final.',
    details: [
      '1. Datos del cliente.',
      '2. Productos y cantidades; el sistema calcula impuestos y total.',
      '3. Comisión Pipeline B, solo si la venta la aplica.',
      '4. Método de pago: efectivo o enlace de pago.',
      'El consecutivo de la factura se toma automáticamente al emitirla.',
    ],
  },
  cliente: {
    title: 'Flujo de datos del cliente',
    description: 'Identifica a quién se le factura.',
    details: [
      '1. Elige tipo de persona y tipo de documento.',
      '2. Escribe el número: si el cliente ya existe en terceros, sus datos se cargan solos.',
      '3. Si no existe, completa los campos obligatorios; se registra al confirmar.',
      '4. Elige primero el departamento y después la ciudad.',
    ],
  },
  productos: {
    title: 'Flujo de productos y cantidades',
    description: 'Arma el detalle de la venta.',
    details: [
      '1. Busca por nombre o SKU; solo aparecen productos activos para venta y con stock.',
      '2. Elige el color cuando el producto lo maneje.',
      '3. La cantidad no puede superar lo disponible sumando todas las bodegas.',
      '4. Base, impuestos y total los calcula el servidor y se vuelven a validar al confirmar.',
    ],
  },
  pipelineB: {
    title: 'Flujo de comisión Pipeline B',
    description: 'Opcional: atribuye la comisión de la venta a un referidor.',
    details: [
      '1. Marca la casilla.',
      '2. Elige un referidor con política BYPASS activa para ventas.',
      '3. La comisión sigue el flujo Pipeline B de la venta aprobada.',
    ],
  },
  pago: {
    title: 'Flujo del método de pago',
    description: 'Último paso: define cómo se cobra.',
    details: [
      'Efectivo: confirma la venta, genera la factura y descuenta Kardex de inmediato.',
      'Otro método: genera un enlace de pago Wompi para copiar y compartir.',
      'Con enlace, la factura y el descuento de inventario ocurren solo cuando el pago queda APPROVED.',
    ],
  },
};
