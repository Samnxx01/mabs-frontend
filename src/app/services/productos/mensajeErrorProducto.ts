/** @module Texto de error legible para la gestion de productos. Funcion pura. */
/** Mensaje del error sin el prefijo `[codigo]` del cliente HTTP; `fallback` si no es un `Error`. */
export const mensajeErrorProducto = (error: unknown, fallback: string): string => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
