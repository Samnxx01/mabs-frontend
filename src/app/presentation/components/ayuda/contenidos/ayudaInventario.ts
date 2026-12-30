/**
 * Contenido de ayuda de los flujos de inventario y compras (ajustes, causales, tipos de movimiento, órdenes de compra,
 * comprobantes de entrada, proveedores, moneda, valuación y reportes). Dato puro, redactado a partir de las validaciones
 * reales de los services de `server-mabs/src/services/inventario` y de su OpenAPI.
 * EN: Help content for inventory and purchasing flows (pure data, mirrors backend rules).
 */
import type { BloqueAyuda } from './tipos';

/** Modal «Causales de ajuste parametrizadas». */
export const AYUDA_CAUSALES_AJUSTE: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué es una causal',
    puntos: [
      'El motivo que se elige al solicitar un ajuste de inventario (merma, daño, error de conteo…).',
      'Cada causal está relacionada con un tipo de movimiento activo, que define si el kardex registra entrada o salida.',
    ],
  },
  {
    titulo: 'Editar y eliminar',
    puntos: [
      'El código no cambia después de crearla; nombre, descripción y estado sí.',
      'Solo se elimina si ningún ajuste la usa; si ya fue usada, desactívala.',
      'Cada cambio queda en la auditoría.',
    ],
  },
];

/** Submodal «Registrar / Editar causal de ajuste». */
export const AYUDA_CAUSAL_AJUSTE_FORM: readonly BloqueAyuda[] = [
  {
    titulo: 'Campos',
    puntos: [
      'Código: obligatorio y único (por ejemplo AJUSTE_CALIDAD); no se modifica al editar.',
      'Nombre: obligatorio. Descripción: opcional.',
      'Tipo de movimiento relacionado: obligatorio; debe existir y estar activo.',
    ],
  },
  {
    titulo: 'Para qué sirve el tipo de movimiento',
    puntos: [
      'Indica cómo entra el ajuste al kardex. Un tipo de movimiento sin causal activa no puede usarse para solicitar ajustes.',
    ],
  },
];

/** Modal «Tipos de ajuste parametrizados». */
export const AYUDA_TIPOS_AJUSTE: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué es un tipo de ajuste',
    puntos: [
      'Define la dirección del ajuste en el kardex: POSITIVO (entra) o NEGATIVO (sale).',
      'Al solicitar ajustes solo se listan comprobantes de entrada APROBADOS y confirmados en kardex.',
    ],
  },
  {
    titulo: 'Reglas al usarlos',
    puntos: [
      'Los ajustes negativos deben registrarse con causal TRASLADO y exigen stock suficiente en la bodega.',
      'ERROR_CONTEO_ENTRADA debe ser positivo y vincular un comprobante de entrada; el SKU debe pertenecer a ese comprobante.',
      'El ajuste queda SOLICITADO sin mover stock; se aprueba o se rechaza solo desde ese estado.',
    ],
  },
  {
    titulo: 'Editar y eliminar',
    puntos: [
      'El código no cambia. Solo se elimina si ningún ajuste lo usa; si no, desactívalo.',
    ],
  },
];

/** Submodal «Registrar / Editar tipo de ajuste». */
export const AYUDA_TIPO_AJUSTE_FORM: readonly BloqueAyuda[] = [
  {
    titulo: 'Campos',
    puntos: [
      'Código: elige uno predefinido o escríbelo; es obligatorio y no se modifica al editar.',
      'Nombre: obligatorio. Descripción: opcional.',
      'Dirección: POSITIVO (entrada) o NEGATIVO (salida); el ajuste se rechaza si el tipo no tiene una dirección válida.',
    ],
  },
];

/** Modal «Parametrizar tipos de movimiento». */
export const AYUDA_TIPOS_MOVIMIENTO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los tipos de entrada o salida con los que se clasifica cada movimiento del kardex (por ejemplo ENTRADA_COMPRA).',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Código y nombre: obligatorios; el código es único.',
      'Naturaleza: ENTRADA o SALIDA. Un movimiento se rechaza si su tipo no corresponde a la naturaleza de la operación.',
      'Estado: un tipo inactivo no se puede usar en movimientos nuevos.',
    ],
  },
  {
    titulo: 'Eliminar',
    puntos: [
      'El borrado es físico y solo procede si nada lo usa. Cada cambio queda auditado.',
    ],
  },
];

/** Modal «Tipos de producto». */
export const AYUDA_TIPOS_PRODUCTO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los tipos con los que se clasifican los productos (por ejemplo SERVICIO).',
      'Nombre: obligatorio. Código: si lo dejas vacío se genera desde el nombre.',
    ],
  },
  {
    titulo: 'Afecta inventario',
    puntos: [
      'Indica si los productos de ese tipo mueven kardex y stock. Un servicio normalmente no afecta inventario.',
    ],
  },
];

/** Modal «Reporte kardex». */
export const AYUDA_REPORTE_KARDEX: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Los movimientos del kardex (entradas, salidas y reversiones) con el saldo resultante por SKU y bodega.',
      'Los datos salen del registro de movimientos y del saldo de inventario; es de solo lectura.',
    ],
  },
  {
    titulo: 'Inmutable',
    puntos: [
      'Un movimiento no se edita ni se borra: los errores se corrigen con una contrapartida (reversión o ajuste).',
    ],
  },
];

/** Modal «Histórico de valor». */
export const AYUDA_HISTORICO_VALOR: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Cada cambio del valor del SKU desde su primer registro en el kardex, con el valor anterior y el nuevo.',
      'Es de solo lectura: el historial se agrega con cada movimiento, nunca se reescribe.',
    ],
  },
];

/** Modal «Parametrización estados — Orden de compra». */
export const AYUDA_ESTADOS_ORDEN_COMPRA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'El flujo de estados de la orden de compra: estado inicial, estado al confirmar y acciones permitidas en cada uno.',
    ],
  },
  {
    titulo: 'Reglas al guardar',
    puntos: [
      'Debe haber al menos un estado activo y exactamente un estado inicial activo.',
      'Cada estado destino de confirmación debe existir y estar activo; si no, confirmar una orden falla.',
      'Solo se edita una orden en los estados que permiten edición.',
      'El cambio y su auditoría se guardan juntos.',
    ],
  },
];

/** Diálogo «Parametrizar tipo de movimiento–estado». */
export const AYUDA_TIPO_MOVIMIENTO_ESTADO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Cómo participa un estado del catálogo en el flujo del tipo de movimiento actual.',
      'Al guardar se reemplazan las relaciones de ese tipo de movimiento con las que dejes en la lista.',
    ],
  },
];

/** Modal «Nueva / Editar orden de compra». */
export const AYUDA_ORDEN_COMPRA: readonly BloqueAyuda[] = [
  {
    titulo: 'Documento del proveedor',
    puntos: [
      'Informa el número de remisión o el de factura electrónica, uno solo; no ambos.',
      'El proveedor debe existir con ese NIT; nombre y NIT son obligatorios.',
      'El concepto es obligatorio y queda en el documento.',
    ],
  },
  {
    titulo: 'Ítems',
    puntos: [
      'Debe haber al menos un ítem. Cada SKU debe existir en el catálogo de productos.',
      'El impuesto de cada línea debe estar entre 0 y 100 %.',
    ],
  },
  {
    titulo: 'Numeración y edición',
    puntos: [
      'El número OC lo asigna la secuencia ORDEN_COMPRA al crear; no cambia al editar.',
      'Solo se edita en los estados que lo permiten (Verificación). El proveedor no se cambia al editar.',
      'Con movimientos de inventario la orden ya no admite cambios. Editar exige una justificación.',
    ],
  },
];

/** Modal «Detalles orden de compra». */
export const AYUDA_DETALLE_ORDEN_COMPRA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Los datos de la orden, sus ítems y su estado.',
    ],
  },
  {
    titulo: 'Confirmar orden',
    puntos: [
      'Cambia la orden al estado destino parametrizado y genera su comprobante contable.',
      'Se rechaza si el estado actual no permite confirmar, si no tiene secuencia ORDEN_COMPRA, si no tiene líneas válidas, si un SKU no está en el catálogo o si ya tiene comprobante.',
    ],
  },
];

/** Diálogo «Eliminar orden de compra». */
export const AYUDA_ELIMINAR_ORDEN_COMPRA: readonly BloqueAyuda[] = [
  {
    titulo: 'Cuándo se puede',
    puntos: [
      'Solo órdenes en verificación y sin comprobantes de entrada asociados.',
      'Si la orden ya generó comprobante contable no se elimina: sus asientos no se borran.',
    ],
  },
  {
    titulo: 'Justificación',
    puntos: [
      'Es obligatoria. En el caso omiso del tenant hay que confirmarlo y registrar una observación; queda auditado con fecha, hora, usuario e IP.',
    ],
  },
];

/** Diálogo «Desactivar proveedor». */
export const AYUDA_DESACTIVAR_PROVEEDOR: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'El proveedor deja de aparecer en el catálogo y no se puede elegir en órdenes nuevas.',
      'Las órdenes y documentos existentes conservan sus datos.',
    ],
  },
];

/** Modal «Nuevo / Editar proveedor». */
export const AYUDA_PROVEEDOR: readonly BloqueAyuda[] = [
  {
    titulo: 'Campos',
    puntos: [
      'Nombre y NIT: obligatorios. El NIT es único: no puede haber dos proveedores con el mismo.',
      'Ubicación: país, departamento y ciudad van completos o vacíos; el departamento debe ser del país y la ciudad del departamento.',
      'Tipo de proveedor: debe existir en el catálogo.',
    ],
  },
  {
    titulo: 'Uso',
    puntos: [
      'Sus datos se toman al crear órdenes de compra. Cada cambio queda auditado con el usuario.',
    ],
  },
];

/** Diálogo «Tipo de proveedor». */
export const AYUDA_TIPO_PROVEEDOR: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'El catálogo de tipos usado en el formulario de proveedores.',
      'Código y nombre son obligatorios; el código es único.',
      'Solo se elimina un tipo que no tenga proveedores asociados.',
    ],
  },
];

/** Modal «Responsabilidades fiscales DIAN» del proveedor. */
export const AYUDA_RESPONSABILIDADES_PROVEEDOR: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los códigos de responsabilidad fiscal del proveedor que se informan en los documentos electrónicos DIAN.',
      'También determinan qué reglas contables (por ejemplo retenciones) aplican a ese proveedor.',
    ],
  },
  {
    titulo: 'Regla',
    puntos: [
      'R-99-PN (no responsable) no se combina con otras responsabilidades.',
    ],
  },
];

/** Modal «Comprobante de entrada» (detalle y confirmación). */
export const AYUDA_COMPROBANTE_ENTRADA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué es',
    puntos: [
      'El documento que registra la mercancía recibida de una orden de compra y la entra al kardex.',
    ],
  },
  {
    titulo: 'Confirmar',
    puntos: [
      'Genera los movimientos de kardex y el comprobante contable de entrada.',
      'Cada SKU debe estar en la orden y en el catálogo, con la misma bodega y el mismo costo de la orden.',
      'La cantidad recibida no puede superar el pendiente de la línea, y la orden no puede estar cerrada.',
    ],
  },
  {
    titulo: 'Editar',
    puntos: [
      'Solo mientras está pendiente de aprobación y sin movimientos; debe conservar al menos un ítem.',
    ],
  },
];

/** Diálogo «Anular comprobante de entrada». */
export const AYUDA_ANULAR_COMPROBANTE_ENTRADA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Si hay movimientos de kardex, crea reversiones independientes (contrapartidas); no borra los originales.',
      'Revierte también el comprobante contable y la cantidad recibida en la orden de compra.',
      'Si no hay movimientos, solo cambia el estado.',
    ],
  },
  {
    titulo: 'Reglas',
    puntos: [
      'La justificación es obligatoria, de al menos 5 caracteres. Un comprobante ya anulado no se vuelve a anular.',
      'Después se puede regenerar reutilizando la misma secuencia y los mismos ítems.',
    ],
  },
];

/** Modal «Parametrizar comprobante de entrada». */
export const AYUDA_PARAM_COMPROBANTE_ENTRADA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Elige la orden de compra y el documento soporte (tipo y número, obligatorios) del comprobante.',
      'Con recepción automática solo aparecen órdenes con pendiente por recibir.',
      'Con recepción manual el comprobante queda en borrador hasta confirmarlo.',
    ],
  },
  {
    titulo: 'Secuencia',
    puntos: [
      'El número se reserva de la secuencia del documento soporte; si ya está ocupado, se rechaza.',
    ],
  },
];

/** Diálogo «Parametrizar método de valuación». */
export const AYUDA_METODO_VALUACION: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué define',
    puntos: [
      'Cómo se calcula el costo de las salidas: PROMEDIO ponderado o FIFO (PEPS), y el año fiscal desde el que rige.',
    ],
  },
  {
    titulo: 'Reglas',
    puntos: [
      'El año fiscal debe estar entre 2000 y 2100.',
      'No se puede cambiar el método si ya hay movimientos en ese año.',
      'El cambio queda auditado.',
    ],
  },
];

/** Diálogo «Actualizar tarjeta» de la configuración de inventario. */
export const AYUDA_TARJETA_INVENTARIO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Edita el título, la descripción y los datos visibles de la tarjeta en Configuración de inventario.',
      'No cambia permisos ni datos de inventario. El cambio queda auditado.',
    ],
  },
];

/** Modal «Parametrizar moneda de inventario». */
export const AYUDA_MONEDA_INVENTARIO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'La moneda base y la moneda de compra del inventario, los decimales y las conversiones por TRM.',
    ],
  },
  {
    titulo: 'Reglas',
    puntos: [
      'Ambas monedas son obligatorias y deben estar seleccionadas para inventario.',
      'Decimales: entero de 0 a 6.',
      'Conversiones: sin pares repetidos, sin convertir una moneda contra sí misma y con tasa mayor a 0.',
    ],
  },
];

/** Diálogo «Visualizador de conversiones». */
export const AYUDA_VISOR_CONVERSIONES: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Las conversiones registradas en la configuración de moneda de inventario. Es de solo lectura.',
      'Al registrar una TRM nueva, la activa anterior pasa a histórica.',
    ],
  },
];

/** Modales de catálogos y configuración de libros fiscales. */
export const AYUDA_LIBRO_FISCAL_CATALOGO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los catálogos de tipos de libro fiscal y de periodicidades que se usan al definir los libros.',
      'Al guardar se reemplaza el catálogo; debe quedar al menos un registro activo.',
      'El cambio queda auditado.',
    ],
  },
];

/** Modal «Formatos de libro fiscal». */
export const AYUDA_LIBRO_FISCAL_FORMATOS: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los formatos de salida del libro. Al guardar se reemplazan por la lista actual.',
      'Los códigos se guardan en mayúsculas; las filas sin código o sin nombre se descartan.',
      'Una lista vacía limpia los formatos del libro.',
    ],
  },
];

/** Modal «Periodicidades de libro fiscal». */
export const AYUDA_LIBRO_FISCAL_PERIODICIDADES: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Con qué periodicidad se genera el libro. Al guardar se reemplazan por la lista actual; una lista vacía las limpia.',
      'Las periodicidades salen del catálogo activo.',
    ],
  },
];
