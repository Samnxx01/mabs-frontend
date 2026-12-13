/** Comando local de selección: abrir el módulo no contabiliza; el servidor verificará origen y entidad al solicitar. */
export const ABRIR_CONTABILIDAD_MOVIMIENTO = 'mabs:abrir-contabilidad-movimiento';
let pendiente: string | null = null;
export function seleccionarMovimientoContable(id: string) {
  pendiente = id;
  window.dispatchEvent(new CustomEvent(ABRIR_CONTABILIDAD_MOVIMIENTO, { detail: { movimientoId: id } }));
}
/** Conserva una selección hecha mientras termina de cargar el contenedor diferido. */
export function consumirMovimientoContable(): string | null { const id = pendiente; pendiente = null; return id; }
