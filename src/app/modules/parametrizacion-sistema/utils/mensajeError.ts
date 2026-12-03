/**
 * Texto de un error de la API listo para un aviso: sin el prefijo técnico `[status]` que añade `apiFetch`.
 */
export const mensajeVisible = (error: unknown, respaldo: string): string =>
  (error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '').trim() : '') || respaldo;
