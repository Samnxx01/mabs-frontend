/**
 * @module
 * Totales de comisiones por referidos (vouchers). Fórmulas movidas tal cual desde GestionReferidosPartes y
 * MembershipDashboardPartes, que las tenían duplicadas. Funciones puras.
 */

/** Campos de un voucher que intervienen en los totales. */
export interface VoucherConMonto {
    montoGanado?: unknown;
    status?: string;
}

/** Campos del usuario referido que intervienen en sus totales. */
export interface UsuarioConTotales {
    saldoInicial?: number;
    saldoActual?: number;
    totalGenerado?: number;
    totalPagado?: number;
    totalPendiente?: number;
    vouchers: Array<VoucherConMonto | null | undefined>;
}

/** Descarta entradas vacías que a veces llegan en las listas de vouchers. */
export const isVoucher = <T>(voucher: T | null | undefined): voucher is T => Boolean(voucher);

export const voucherMonto = (voucher: { montoGanado?: unknown } | null | undefined): number => Number(voucher?.montoGanado) || 0;

export const totalesDesdeVouchers = (vouchers: Array<VoucherConMonto | null | undefined>) => {
    const vouchersValidos = vouchers.filter(isVoucher);
    const totalGenerado = vouchersValidos.reduce((acc, v) => acc + voucherMonto(v), 0);
    const totalPendiente = vouchersValidos
        .filter((v) => v.status === 'pendiente')
        .reduce((acc, v) => acc + voucherMonto(v), 0);
    const totalPagado = vouchersValidos
        .filter((v) => v.status === 'pagado')
        .reduce((acc, v) => acc + voucherMonto(v), 0);
    const saldoInicial = vouchersValidos.length ? voucherMonto(vouchersValidos[0]) : 0;
    return { totalGenerado, totalPendiente, totalPagado, saldoInicial };
};

export const resolverTotalesUsuario = (usuario: UsuarioConTotales) => {
    const desdeVouchers = totalesDesdeVouchers(usuario.vouchers);
    const totalPendiente = Number(usuario.totalPendiente ?? usuario.saldoActual ?? desdeVouchers.totalPendiente) || 0;
    const totalPagado = Number(usuario.totalPagado ?? desdeVouchers.totalPagado) || 0;
    const totalGenerado = Number(usuario.totalGenerado ?? desdeVouchers.totalGenerado) || (totalPendiente + totalPagado);
    const saldoInicial = Number(usuario.saldoInicial ?? desdeVouchers.saldoInicial) || 0;
    return {
        saldoInicial,
        saldoActual: totalPendiente,
        totalGenerado,
        totalPagado,
        totalPendiente,
    };
};

/** Suma de generado, pagado y pendiente de todos los usuarios (tarjetas globales). */
export const totalesGlobalesReferidos = (usuarios: UsuarioConTotales[]) =>
    usuarios.reduce(
        (acc, usuario) => {
            const t = resolverTotalesUsuario(usuario);
            return {
                generado: acc.generado + t.totalGenerado,
                pagado: acc.pagado + t.totalPagado,
                pendiente: acc.pendiente + t.totalPendiente,
            };
        },
        { generado: 0, pagado: 0, pendiente: 0 }
    );
