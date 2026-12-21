export const fecha = (valor: string) => new Date(valor).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
export const pesos = (valor: number) => `$${Math.round(valor).toLocaleString('es-CO')}`;
