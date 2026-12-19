/** Textos de la ayuda detallada de «Comprar membresía». */
export const AYUDA_COMPRA_MEMBRESIA = [
  { titulo: 'Qué hace', puntos: [
    'Genera la membresía predeterminada (la sincronizada) para el correo que escribas.',
    'Si el correo no tiene cuenta, se crea como invitado pendiente de verificar.',
  ] },
  { titulo: 'Referidor', puntos: [
    'Predeterminado usa USER_REFERIDOS_PADRE y exige que tenga una política activa para Pipeline A.',
    'También puedes elegir un usuario activo, verificado y con membresía vigente dentro de tu alcance.',
    'La compra queda a su nombre: él y los niveles superiores reciben comisión según la parametrización de generaciones.',
    'El referidor elegido solo funciona con pago en efectivo y no puede ser el mismo invitado.',
  ] },
  { titulo: 'Pago en efectivo recibido', puntos: [
    'Márcalo solo si ya recibiste el dinero: registra el pago como APPROVED, activa la membresía y genera la factura.',
    'Necesita el permiso para aprobar efectivo y que la membresía tenga habilitado el método EFECTIVO.',
    'Sin marcarlo, la membresía no se activa hasta que exista un pago aprobado.',
  ] },
  { titulo: 'Si el botón está bloqueado o falla', puntos: [
    '«USER_REFERIDOS_PADRE no tiene una política activa»: activa su política o elige un referidor y marca efectivo.',
    'La lista de referidores sale vacía: nadie tiene membresía vigente en tu alcance o no puedes aprobar efectivo.',
    '«Ese correo ya tiene esta membresía vigente»: no hace falta comprarla de nuevo.',
    '«El referidor no tiene membresía activa o está fuera de tu alcance»: elige otro.',
  ] },
];
