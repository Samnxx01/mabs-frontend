/**
 * Próximo consecutivo tras recalcular una secuencia: manda `proximoConsecutivo` y, si no viene, `siguiente`.
 * La elección se hace ANTES de convertir a número: `Number(undefined)` es NaN (no es nulo) y anularía el respaldo.
 */
export const proximoTrasRecalculo = (respuesta: { proximoConsecutivo?: unknown; siguiente?: unknown }): number =>
  Math.max(0, Number(respuesta.proximoConsecutivo ?? respuesta.siguiente ?? 0));
