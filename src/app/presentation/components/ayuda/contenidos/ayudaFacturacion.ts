/**
 * Contenido de ayuda de los flujos de facturación, secuencias y medios de pago. Dato puro, redactado a partir de las
 * reglas reales del backend (secuencias de venta, reseteo, anulación, notas de compra, métodos de pago, documento soporte).
 * EN: Help content for invoicing, sequences and payment-method flows (pure data, mirrors backend rules).
 */
import type { BloqueAyuda } from './tipos';

/** Modal «Secuencia de notas crédito y débito» de compras. */
export const AYUDA_SECUENCIAS_NOTA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'La numeración interna de las notas crédito y débito de compras: prefijo + número con ancho fijo (por ejemplo NCC000001).',
      'Si no la has guardado, se usan los valores por defecto: NCC y NDC con 6 dígitos.',
    ],
  },
  {
    titulo: 'Reglas',
    puntos: [
      'Prefijo: 1 a 10 letras o números, sin espacios. No puede ser igual al de la otra nota.',
      'Ancho del número: de 1 a 12 dígitos.',
      '«Continuar desde» es opcional y solo acepta un número mayor al último usado: la numeración nunca retrocede.',
      'Si el número resultante ya fue usado, el sistema rechaza el cambio.',
    ],
  },
  {
    titulo: 'Notas de ajuste a documento soporte',
    puntos: [
      'No usan esta secuencia: toman el prefijo y el consecutivo de su resolución DIAN (NOTA_AJUSTE_DOCUMENTO_SOPORTE).',
    ],
  },
];

/** Modal «Auditoría de reseteos». */
export const AYUDA_AUDITORIA_RESETEOS: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Cada reseteo de una secuencia de venta: quién lo hizo, cuándo, el ciclo que se cerró, en qué número iba el contador y cuántas emisiones se archivaron.',
      'En factura electrónica también muestra el ambiente DIAN y la resolución comprobada al resetear.',
    ],
  },
  {
    titulo: 'Por qué existe',
    puntos: [
      'Resetear no borra el histórico: las emisiones se archivan y el reseteo queda auditado. Esta lista es de solo lectura.',
    ],
  },
];

/** Modal «Secuencias de venta». */
export const AYUDA_SECUENCIAS_VENTA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'El consecutivo de cada tipo de referencia de venta. El número avanza al emitir, no al guardar.',
      'Número = prefijo del tipo + consecutivo rellenado con ceros hasta los dígitos de secuencia.',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Dígitos de secuencia (1 a 12): definen el límite técnico; por ejemplo, 6 dígitos admiten hasta 999.999.',
      'Límite de registros: con límite, las emisiones se agrupan en ciclos del tamaño del máximo (el ciclo 2 empieza en máximo + 1); sin límite, solo aplica el límite técnico por dígitos.',
      'Máximo de registros: cantidad de emisiones por ciclo; no puede superar la capacidad de los dígitos.',
      'Sincronización automática (solo contador de productos): en cada alta el contador se corrige contra el total real de productos y nunca baja; apagada, usa el siguiente guardado.',
      'Ambiente DIAN (factura electrónica): sandbox o producción. Si no coincide con la Configuración DIAN activa, la emisión se bloquea.',
    ],
  },
  {
    titulo: 'Recalcular y resetear',
    puntos: [
      'Recalcular sincroniza el contador con las emisiones registradas.',
      'Resetear archiva las emisiones del tipo, las audita y empieza un ciclo nuevo (contador 0, próximo 1).',
      'Una factura electrónica solo se resetea cuando cumplió su ciclo en la resolución DIAN del ambiente activo; si no, el sistema lo rechaza.',
      'El botón «Auditoría» muestra todos los reseteos realizados.',
    ],
  },
];

/** Modal «Nuevo tipo de referencia» / «Editar o duplicar tipo». */
export const AYUDA_TIPO_REFERENCIA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué crea',
    puntos: [
      'Un tipo de secuencia de venta (por ejemplo, venta POS o factura electrónica) que luego eliges en «Secuencias de venta».',
      'Al editar se cargan los datos del tipo; si cambias el código, se inserta un tipo nuevo en lugar de modificarlo.',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Nombre en selector: el texto que verás al elegir el tipo.',
      'Código: identificador único del tipo; se guarda en mayúsculas.',
      'Clasificación de emisión: agrupa el tipo (por ejemplo, factura electrónica). Con «Parametrizar» creas una clasificación nueva con nombre técnico y etiqueta visible.',
      'Prefijo: letras que anteceden al consecutivo en el número emitido.',
    ],
  },
];

/** Diálogo «Anular factura». */
export const AYUDA_ANULAR_FACTURA: readonly BloqueAyuda[] = [
  {
    titulo: 'Cuándo se puede anular',
    puntos: [
      'Solo una factura confirmada que no fue transmitida a la DIAN.',
      'Si ya está en envío, enviada o aceptada por la DIAN, no se anula: la corrección es una nota crédito electrónica.',
    ],
  },
  {
    titulo: 'Qué hace',
    puntos: [
      'Marca la factura como anulada y reversa el kardex: las salidas vuelven a entrar como un movimiento de contrapartida; no se borran.',
      'Si la factura tenía factura electrónica pendiente, ya no se transmitirá.',
    ],
  },
  {
    titulo: 'Motivo',
    puntos: [
      'Es obligatorio, de 5 a 300 caracteres, y queda con el nombre de quien anuló.',
    ],
  },
];

/** Diálogo de detalle de la factura electrónica de un pedido. */
export const AYUDA_FACTURA_ELECTRONICA_PEDIDO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'El estado de la factura ante la DIAN, el CUFE, el cliente, el total y la referencia de venta del pedido.',
      'La línea de eventos registra cada paso de la transmisión con la respuesta de la DIAN.',
    ],
  },
  {
    titulo: 'Cómo leerlo',
    puntos: [
      'Junto al estado y a cada evento hay una ayuda que explica su significado.',
      'Si la DIAN rechazó, se listan las reglas incumplidas con su explicación: corrige el dato y vuelve a emitir.',
    ],
  },
];

/** Diálogo de vista del PDF de la factura de un pedido. */
export const AYUDA_VISTA_FACTURA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'La representación de la factura generada por el sistema, tal como se descarga o se envía al cliente.',
      'Es de solo lectura: para corregir una factura usa anulación (si no fue transmitida) o nota crédito.',
    ],
  },
];

/** Diálogo «Venta en efectivo confirmada». */
export const AYUDA_RECIBO_EFECTIVO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué pasó',
    puntos: [
      'La venta en efectivo quedó registrada como pagada: se creó la factura y se descontó el kardex.',
      'El cambio mostrado es la diferencia entre lo recibido y el total.',
    ],
  },
  {
    titulo: 'Siguiente paso',
    puntos: [
      'Entrega el recibo al cliente. Si hubo un error, la factura se puede anular mientras no se haya transmitido a la DIAN.',
    ],
  },
];

/** Submodal «Nuevo / Editar método de pago». */
export const AYUDA_METODO_PAGO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué crea',
    puntos: [
      'Un método de pago del tenant y su equivalencia con el medio de pago DIAN (Lista 15A) que viaja en la factura electrónica.',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Código: obligatorio y único; se guarda en mayúsculas y los espacios se reemplazan por guion bajo.',
      'Nombre: obligatorio. Descripción: opcional.',
      'Medio de pago DIAN: obligatorio; se toma del catálogo DIAN.',
      'Asociación bancaria: sin banco (efectivo, tarjeta), un banco (exactamente una entidad) o varios bancos (al menos una). Los bancos deben estar activos.',
      'Activo: un método inactivo no se puede usar para pagar.',
    ],
  },
  {
    titulo: 'Métodos del sistema',
    puntos: [
      'Los métodos del sistema no se eliminan: se desactivan.',
    ],
  },
];

/** Modal «Catálogo DIAN — medios de pago». */
export const AYUDA_CATALOGO_MEDIOS_DIAN: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los códigos de la Lista 15A de la DIAN que se envían como PaymentMeansCode en la factura electrónica (por ejemplo 10 = efectivo).',
      'Cada método de pago se mapea a uno de estos códigos.',
    ],
  },
  {
    titulo: 'Cuidado',
    puntos: [
      'Usa los códigos oficiales: un código inexistente hace que la DIAN rechace la factura.',
    ],
  },
];

/** Modal «Dar alcance SA / TG» de métodos de pago. */
export const AYUDA_ALCANCE_METODOS_PAGO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Aplica los tenants seleccionados a los métodos de pago y catálogos existentes y a los que se creen después, aunque tengan otro propietario.',
      'Conserva los estados y los propietarios de cada registro.',
    ],
  },
  {
    titulo: 'Quién puede',
    puntos: [
      'Solo el usuario raíz del sistema, y únicamente sobre tenants dentro de su alcance; un tenant fuera de alcance se rechaza.',
    ],
  },
];

/** Modal «Parametrización documento soporte». */
export const AYUDA_CONFIG_DOCUMENTO_SOPORTE: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los tipos de documento soporte interno de inventario (por ejemplo recepción de orden de compra) y su numeración.',
      'Número = prefijo + consecutivo con el ancho de dígitos de secuencia.',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Código: tipo del documento (por ejemplo RECEPCION_OC). Prefijo: letras del número.',
      'Siguiente #: próximo consecutivo. No puede quedar por debajo del siguiente automático calculado con las emisiones reales.',
      'Activo: solo los tipos activos se usan al registrar movimientos.',
    ],
  },
  {
    titulo: 'No confundir',
    puntos: [
      'Esta numeración es interna. El documento soporte electrónico de la DIAN usa su propia resolución y secuencia.',
    ],
  },
];
