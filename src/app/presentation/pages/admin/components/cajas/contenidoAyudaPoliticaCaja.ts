/**
 * Ayuda de cada pestaña del formulario de política de caja. Describe lo que hace HOY el backend
 * (`helpers/cajas/evaluadorOperacionCaja.js`, `helpers/cajas/politicaCaja.js`, `services/cajas/*`, `services/pos/*`):
 * qué se valida al guardar, en qué operación real del POS se exige y qué solo evalúa el simulador.
 * Solo contenido, sin imports: si cambia el comportamiento del backend, se actualiza aquí.
 * EN: Per-tab help of the cash policy form, aligned with what the backend enforces today.
 */

/** APLICA: se exige en operaciones reales. PARCIAL: una parte sí. SIMULADOR: solo el simulador la evalúa. */
export type AplicacionRegla = 'APLICA' | 'PARCIAL' | 'SIMULADOR';

export interface AyudaSeccionCaja {
  titulo: string;
  aplicacion: AplicacionRegla;
  resumen: string;
  puntos: string[];
}

export const ETIQUETA_APLICACION: Record<AplicacionRegla, string> = {
  APLICA: 'Se aplica en el POS',
  PARCIAL: 'Se aplica en parte',
  SIMULADOR: 'Solo en el simulador por ahora',
};

const SOLO_SIMULADOR = 'El POS todavía no tiene esta operación: estas reglas se guardan y el «Simulador» las evalúa, pero ninguna operación real las exige aún.';

export const AYUDA_POLITICA_CAJA: Record<string, AyudaSeccionCaja> = {
  general: {
    titulo: 'General y vigencia',
    aplicacion: 'APLICA',
    resumen: 'Identifica la política y define desde y hasta cuándo rige.',
    puntos: [
      'Código: de 2 a 40 letras, números, guion o guion bajo. Es único y no se puede cambiar después.',
      'Vigente desde vacío = desde el momento de guardar. Vigente hasta vacío = sin fecha final; si se indica, debe ser posterior al inicio.',
      'De cada código rige la versión más alta cuya vigencia ya empezó: una versión programada a futuro no reemplaza a la actual antes de tiempo.',
      'Prioridad (0 a 999): solo desempata entre políticas igual de específicas; gana el número mayor.',
      'Una política inactiva o vencida no se aplica a nadie.',
      'Guardar nunca modifica una versión: crea la siguiente con el motivo del cambio, su huella encadenada y el registro de auditoría. Si otra persona la editó mientras tanto, el guardado se rechaza y hay que recargar.',
    ],
  },
  alcance: {
    titulo: 'Alcance',
    aplicacion: 'APLICA',
    resumen: 'Define a qué cajas y cajeras se aplica la política.',
    puntos: [
      'Una lista vacía significa «todos». Si marca valores en varias listas, la cajera debe cumplirlas todas (por ejemplo, ese rol Y esa sucursal).',
      'Si varias políticas aplican, gana la más específica: usuario (8 puntos), punto de venta (4), sucursal (2) y rol (1); se suman los de cada lista marcada. Luego decide la prioridad y, por último, la vigencia más reciente.',
      'Se aplica una sola política completa: las reglas de distintas políticas no se mezclan.',
      'Si ninguna política aplica a la cajera y la caja, el POS no aplica restricciones adicionales.',
    ],
  },
  apertura: {
    titulo: 'Apertura y base inicial',
    aplicacion: 'APLICA',
    resumen: 'Se valida al abrir un turno con la base de efectivo que digita la cajera.',
    puntos: [
      'Libre: se acepta cualquier base.',
      'Valor fijo: la base debe ser exactamente la «Base fija» (obligatoria en este modo).',
      'Dentro de un rango: la base debe estar entre la mínima y la máxima; indique al menos una y la mínima no puede superar a la máxima.',
      'Si la base no cumple, el turno no se abre y la cajera ve el motivo.',
    ],
  },
  cierre: {
    titulo: 'Cierre de caja',
    aplicacion: 'APLICA',
    resumen: 'Reglas del cierre del turno y de su duración.',
    puntos: [
      'Exigir observación: sin observación el cierre se rechaza.',
      'Duración máxima del turno: se revisa en cada venta. Superadas esas horas, el POS no deja vender hasta cerrar el turno; cerrar sí se permite. Vacío = sin límite.',
    ],
  },
  arqueos: {
    titulo: 'Arqueos',
    aplicacion: 'PARCIAL',
    resumen: 'Solo el «Arqueo ciego» tiene efecto hoy; el resto queda parametrizado.',
    puntos: [
      'Arqueo ciego: SÍ se aplica. A quien no es superusuario se le oculta el saldo del turno (efectivo esperado y diferencia) en las consultas de turnos. Si en «Consulta de saldos» hay roles configurados, esa lista manda sobre el arqueo ciego.',
      'Permitir arqueos parciales, totales y por turno: solo el simulador los evalúa; el POS aún no tiene la operación de arqueo.',
      'Obligatoriedad y frecuencia: se guardan, pero ninguna operación las exige todavía. Si elige una frecuencia, debe indicar el valor N.',
    ],
  },
  diferencias: {
    titulo: 'Diferencias y tolerancias',
    aplicacion: 'APLICA',
    resumen: 'Se evalúa al cerrar el turno.',
    puntos: [
      'Diferencia = efectivo contado − (base inicial + efectivo vendido en el turno). Negativa es faltante; positiva, sobrante.',
      'El faltante se compara con «Faltante tolerado» y el sobrante con «Sobrante tolerado». Vacío = cualquier diferencia se tolera.',
      'Si la supera: «Permitir» deja cerrar; «Exigir observación» pide escribir una; «Exigir supervisor» necesita una autorización vigente para el cierre; «Bloquear el cierre» no deja cerrar.',
      'El mensaje no revela de cuánto es la diferencia, para no romper el arqueo ciego.',
    ],
  },
  efectivo: {
    titulo: 'Ingresos y retiros de efectivo',
    aplicacion: 'SIMULADOR',
    resumen: SOLO_SIMULADOR,
    puntos: [
      'Permitir ingresos / retiros: si se desactiva, la operación queda bloqueada.',
      'Máximo por ingreso o por retiro: bloquea montos mayores. Vacío = sin límite.',
      'Efectivo máximo en caja: un ingreso no puede dejar la caja por encima de ese valor.',
      'Exigir motivo: sin motivo, el ingreso o retiro se rechaza.',
    ],
  },
  turnos: {
    titulo: 'Entrega y recepción de turnos',
    aplicacion: 'SIMULADOR',
    resumen: SOLO_SIMULADOR,
    puntos: [
      'Permitir entrega y recepción: si se desactiva, la entrega queda bloqueada.',
      'Exigir conteo al entregar: sin efectivo contado, la entrega se rechaza.',
      'Exigir confirmación de quien recibe: si quien recibe no confirma, la entrega se rechaza.',
    ],
  },
  autorizaciones: {
    titulo: 'Autorizaciones de supervisores',
    aplicacion: 'APLICA',
    resumen: 'Cuándo una operación necesita el visto bueno de un supervisor y quién puede darlo.',
    puntos: [
      'Roles que pueden autorizar: los únicos (además del superusuario) que conceden autorizaciones en la pestaña «Autorizaciones». Es obligatorio si la política exige supervisor en algún caso. Nadie puede autorizarse a sí mismo.',
      'Operaciones que siempre exigen supervisor: cada vez que se ejecuten. Hoy tiene efecto en apertura, cierre y venta.',
      'Montos superiores a: exigen supervisor las operaciones con monto mayor a este valor (hoy, la venta). No aplica a la base de apertura ni al cierre.',
      'Cada autorización sirve para una operación, una caja y una cajera, de un solo uso, con monto máximo opcional, y vence a los minutos indicados (15 por defecto).',
      'Sin autorización concedida, el POS pide supervisor: el supervisor elige su nombre y digita su PIN personal. Si es correcto la operación sigue y queda una autorización a su nombre en la pestaña «Autorizaciones»; si no, se rechaza. Si la operación falla, la autorización no se gasta.',
      'PIN de supervisores (botón junto a la ayuda, se habilita al existir una política): cada supervisor crea su propio PIN, aleatorio de 6 dígitos (se muestra una vez) o personalizado de 4 a 8 dígitos, confirmando su contraseña. Nadie más lo ve; un administrador solo puede restablecerlo. Al crear una política se abre solo, con su alcance.',
      'Tras 5 PIN incorrectos seguidos, el PIN de ese supervisor se bloquea 15 minutos.',
    ],
  },
  anulaciones: {
    titulo: 'Anulaciones',
    aplicacion: 'SIMULADOR',
    resumen: SOLO_SIMULADOR,
    puntos: [
      'Permitir anulaciones: si se desactiva, quedan bloqueadas.',
      'Plazo en minutos desde la venta, solo dentro del mismo turno, monto máximo y máximo de anulaciones por turno: superar cualquiera bloquea la anulación. Vacío = sin límite.',
      'Exigir motivo: sin motivo, la anulación se rechaza.',
    ],
  },
  devoluciones: {
    titulo: 'Devoluciones y reembolsos',
    aplicacion: 'SIMULADOR',
    resumen: SOLO_SIMULADOR,
    puntos: [
      'Comerciales y por garantía se configuran por separado: si están permitidas, su plazo en días y los medios de reembolso admitidos (efectivo o bono digital).',
      'Exigir factura: sin la factura de la venta, la devolución se rechaza.',
      'Máximo reembolsable en efectivo: limita solo los reembolsos en efectivo. El «Monto máximo por devolución» de «Límites» también se evalúa.',
      'Vigencia del bono digital: se guarda, pero ninguna operación la usa todavía.',
    ],
  },
  limites: {
    titulo: 'Límites y restricciones',
    aplicacion: 'PARCIAL',
    resumen: 'Topes por venta y bloqueo de operaciones.',
    puntos: [
      'Monto máximo por venta: SÍ se aplica; se compara con el total de la factura (con impuestos).',
      'Máximo en efectivo por venta: SÍ se aplica; cuenta el efectivo que queda en caja (lo recibido menos el cambio).',
      'Operaciones bloqueadas: SÍ se aplica a apertura, cierre y venta; el resto solo en el simulador. Cuidado: si bloquea el cierre, nadie de este alcance podrá cerrar turnos.',
      'Monto máximo por devolución y operaciones bloqueadas sin sesión de caja activa: solo en el simulador. La venta real ya exige siempre un turno abierto.',
    ],
  },
  consultas: {
    titulo: 'Consulta de saldos y movimientos',
    aplicacion: 'APLICA',
    resumen: 'Qué roles pueden ver el saldo de los turnos y las ventas registradas.',
    puntos: [
      'Roles que pueden ver saldos: a los demás se les oculta el saldo del turno. Vacío = todos lo ven, salvo que el arqueo ciego esté activo.',
      'Roles que pueden ver movimientos: a los demás se les rechaza la consulta de ventas del POS. Vacío = todos.',
      'El superusuario siempre ve saldos y movimientos.',
    ],
  },
};

/** Orden de las pestañas que no vienen del catálogo; las demás siguen el orden del catálogo del backend. */
export const PESTANAS_FIJAS_CAJA = ['general', 'alcance'];
