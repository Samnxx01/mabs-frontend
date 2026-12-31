/**
 * Textos del botón de ayuda de las pantallas de compras, DIAN y facturación de servicios: explican el flujo de cada una.
 * Solo contenido; si cambia un flujo, se actualiza aquí.
 * EN: Help texts explaining the flow of each purchasing / DIAN / service-invoicing screen.
 */
export interface AyudaPantalla {
  id: string;
  title: string;
  description: string;
  details: string[];
}

const ayuda = (id: string, title: string, description: string, details: string[]): AyudaPantalla =>
  ({ id: `btn-ayuda-${id}`, title, description, details });

export const AYUDA_PANTALLAS = {
  devolucionesLista: ayuda('devoluciones', 'Flujo de devoluciones a proveedor', 'Devuelve mercancía de una compra ya recibida.', [
    '1. Pulse «Nueva devolución» y elija la recepción de origen. Queda en borrador.',
    '2. Abra la devolución: los botones que ve dependen de su estado y de su rol.',
    '3. Según el flujo configurado se envía, se aprueba y se despacha.',
    '4. Al despachar sale la mercancía del inventario (salida en el kardex).',
    '5. Si el proveedor debe reconocerla, se relaciona la nota crédito.',
    'Anular después del despacho no borra movimientos: registra el reingreso.',
  ]),
  devolucionCrear: ayuda('devolucion-crear', 'Cómo crear una devolución', 'Se crea en borrador; todavía no mueve inventario.', [
    '1. Elija la recepción de origen (debe estar confirmada), el tipo y el motivo.',
    '2. «Por devolver» es lo recibido menos lo ya devuelto. «En kardex» es la existencia actual en la bodega.',
    '3. Escriba la cantidad de cada producto. El máximo es el menor de las dos cifras si el tipo mueve inventario.',
    '4. Pulse «Crear borrador». El envío y la aprobación se hacen desde el detalle.',
  ]),
  devolucionDetalle: ayuda('devolucion-detalle', 'Seguimiento de una devolución', 'Muestra el estado, los productos, las evidencias y las acciones permitidas.', [
    'Solo aparecen las acciones válidas para el estado actual y para su rol.',
    'Algunos motivos exigen observación, evidencia adjunta o número de autorización del proveedor (RMA).',
    'La aprobación puede tener varios niveles según el monto.',
    'Si al despachar la cantidad supera el stock, se muestra un aviso y no se mueve inventario.',
  ]),
  devolucionConfig: ayuda('devolucion-config', 'Cómo parametrizar las devoluciones', 'Define las reglas que sigue cada devolución.', [
    'Estados y Transiciones: el recorrido y qué hace cada paso (aprobar, mover kardex, contabilizar, reversar).',
    'Motivos y Tipos: por qué se devuelve, qué se exige y si mueve inventario.',
    'Reglas de aprobación: quién aprueba según el monto.',
    'Políticas: condiciones por proveedor (plazo, devolución parcial, RMA).',
    'General: opciones globales, como el costo con el que sale la mercancía.',
    'Alcance: qué roles y tenants ven cada pestaña.',
  ]),
  notasLista: ayuda('notas-compra', 'Flujo de notas crédito y débito', 'Registra las notas de una compra y aplica su efecto.', [
    '«Importar XML»: nota electrónica del proveedor. Primero se valida y luego se registra.',
    '«Nota de ajuste»: la emite su empresa sobre un documento soporte.',
    'El concepto elegido define si afecta inventario, costo, contabilidad y aprobación.',
    'Abra la nota para ejecutar las acciones que permita su estado.',
    '«Secuencias»: prefijo y numeración de las notas propias.',
  ]),
  conceptosNota: ayuda('conceptos-nota', 'Conceptos de nota de compra', 'Catálogo que decide qué efecto tiene cada nota.', [
    '«Cargar predeterminados» crea el catálogo inicial.',
    'Cada concepto indica su efecto en inventario, costo, contabilidad y aprobación.',
    'Un concepto no se elimina: se desactiva.',
  ]),
  configDian: ayuda('config-dian', 'Cómo configurar la facturación DIAN', 'Datos con los que se generan, firman y envían los documentos electrónicos.', [
    '1. Complete emisor, software y certificado digital.',
    '2. Registre las resoluciones de numeración o consúltelas en la DIAN.',
    '3. Pruebe en habilitación antes de pasar a producción.',
    '«Transmisión»: ajustes del envío. «Emisores guardados»: configuraciones anteriores.',
    'Al cambiar de emisor, el anterior queda inactivo.',
  ]),
  conceptosFacturacion: ayuda('conceptos-facturacion', 'Conceptos de facturación', 'Servicios que se pueden facturar electrónicamente.', [
    'Cree cada servicio con su tratamiento de IVA antes de facturarlo.',
    'Los conceptos activos se pueden usar en «Factura de servicios».',
    'Un concepto no se elimina: se inactiva.',
  ]),
  facturaServicios: ayuda('factura-servicios', 'Cómo emitir una factura de servicios', 'Emite una factura electrónica sin mover inventario.', [
    '1. Revise el ambiente DIAN que muestra la pantalla.',
    '2. Elija el adquirente y agregue las líneas de servicio.',
    '3. Indique forma y medio de pago; a crédito exige fecha de vencimiento.',
    '4. «Revisar y emitir» muestra la vista previa con impuestos y totales del servidor, sin consumir consecutivo. Si todo está bien, «Todo correcto, emitir»: consume un consecutivo y no se puede deshacer desde aquí.',
    'El subtotal es una vista previa: el servidor calcula impuestos y total.',
  ]),
  documentoSoporte: ayuda('documento-soporte', 'Cómo generar un documento soporte', 'Soporta compras a proveedores no obligados a facturar electrónicamente.', [
    '1. Solo funciona en producción y con una resolución DIAN de documento soporte que tenga su código de secuencia.',
    '2. Elija el vendedor en Terceros e indique si es residente (con NIT y dirección en Colombia) o no residente.',
    '3. Agregue las líneas con su fecha de compra (no futura). «Acumulado semanal» agrupa las compras de una semana.',
    '4. IVA 0, 5 o 19 %. La ReteIVA (15 o 100 %) se calcula sobre el IVA; la ReteRenta, sobre el subtotal. Las retenciones se informan y no se restan del total.',
    '5. «Revisar y emitir» muestra los totales del servidor sin consumir consecutivo. «Todo correcto, emitir» consume el consecutivo y envía a la DIAN.',
  ]),
  posElectronico: ayuda('pos-electronico', 'Cómo vender con el POS electrónico', 'Venta de mostrador con documento equivalente electrónico tiquete POS (Resolución DIAN 000165 de 2023).', [
    '1. Solo funciona en producción, con una resolución DIAN de tipo POS que tenga su código de secuencia y con el fabricante del software diligenciado en la Configuración DIAN (Software).',
    '2. Abra el turno en una caja libre (es el mismo turno del POS de mostrador: el cierre suma ventas y tiquetes).',
    '3. Escanee o digite el SKU. Sin cliente, el tiquete se emite a «Consumidor Final» (222222222222); puede elegir un cliente de Terceros.',
    '4. «Revisar y emitir» muestra los impuestos de las reglas contables de cada producto, el total y el cambio, sin tomar número ni descargar inventario. Si los pagos no alcanzan, «Completar en efectivo».',
    '5. «Todo correcto, emitir» descarga el inventario (rechaza si no hay stock), aplica las reglas de la caja, consume el número de la resolución POS y guarda el tiquete. Un reintento con la misma venta no la duplica.',
    '6. Envío a la DIAN (junto al turno): «Manual» por defecto, el tiquete queda pendiente y se envía con «Enviar a la DIAN» en el resultado o en la lista del turno; «Automático» lo envía al emitir. Cambiar el modo lo confirma un supervisor con su PIN y queda auditado; emitir nunca pide PIN.',
  ]),
} as const;
