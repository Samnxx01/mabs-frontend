

/** Tipos, constantes y utilidades de DashboardPipelineBComision, separados del componente y de su hook. */
export const formatMoney = (value: number, currency = 'COP'): string =>
    Number(value || 0).toLocaleString('es-CO', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
    });

/** Montos de carrito / producto en pesos COP (no centavos Wompi). */

export const formatPesos = (value: number, currency = 'COP'): string =>
    Number(value || 0).toLocaleString('es-CO', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
    });


export const formatDate = (value: string | null): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('es-CO', {
        dateStyle: 'short',
        timeStyle: 'short',
    });
};
