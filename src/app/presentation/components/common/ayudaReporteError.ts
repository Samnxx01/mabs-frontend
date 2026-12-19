import type { SeccionAyuda } from './AyudaSecciones';

/** Ayuda de la ventana «Algo salió mal». */
export const AYUDA_REPORTE_ERROR: SeccionAyuda[] = [
  { titulo: '¿Por qué aparece esta ventana?', puntos: [
    'Algo falló mientras usabas la pantalla. «Componente afectado» y «Ruta» indican dónde ocurrió; no tienes que copiarlos, viajan con el reporte.',
  ] },
  { titulo: 'Qué escribir en «¿Qué estabas haciendo?»', puntos: [
    'La acción exacta: qué botón pulsaste o qué querías guardar.',
    'Con qué datos, por ejemplo el número de pedido o el nombre del registro, y si se repite al intentarlo de nuevo.',
    'No escribas contraseñas ni datos de tarjetas.',
  ] },
  { titulo: 'Qué severidad elegir', puntos: [
    'Alta: no puedes continuar con tu trabajo.',
    'Media: puedes continuar, pero con dificultad o dando un rodeo.',
    'Baja: es una molestia menor.',
  ] },
  { titulo: 'Botones', puntos: [
    '«Enviar reporte» se habilita cuando escribes la descripción y te entrega un radicado para hacer seguimiento.',
    '«Cerrar» sale de la ventana sin enviar lo que escribiste.',
  ] },
];

/** Ayuda de la misma ventana cuando el reporte ya quedó radicado. */
export const AYUDA_REPORTE_RADICADO: SeccionAyuda[] = [
  { titulo: 'Tu reporte ya fue enviado', puntos: [
    '«Radicado» es el número de tu caso: guárdalo para preguntar por él.',
    '«Copiar radicado» lo deja listo para pegarlo en un mensaje.',
    '«Consultar estado» actualiza en qué va el caso.',
  ] },
];
