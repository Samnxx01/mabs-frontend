/** Estado de sincronizacion publicado por el backend desde su configuracion de entorno. */
let activo = false;
const oyentes = new Set<(valor: boolean) => void>();

export const autoVinculoHabilitado = (): boolean => activo;
export const actualizarAutoVinculoDesdeRespuesta = (valor: unknown): void => {
  if (valor !== 'true' && valor !== 'false') return;
  const siguiente = valor === 'true';
  if (siguiente === activo) return;
  activo = siguiente;
  oyentes.forEach(oyente => oyente(activo));
};
export const suscribirEstadoAutoVinculo = (oyente: (valor: boolean) => void): (() => void) => {
  oyentes.add(oyente);
  return () => { oyentes.delete(oyente); };
};