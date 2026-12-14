export const dinero = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 2,
  }).format(Number(valor || 0));

export const fecha = (valor?: string) =>
  valor ? new Date(valor).toLocaleString('es-CO') : 'Sin fecha';

