/**
 * @module
 * Datos del panel "Mi programa de membresía": tipos, saneado, totales, orden por jerarquía y alertas de vigencia.
 * Movido tal cual desde MembershipDashboardPartes y useMembershipDashboard. Funciones puras.
 */
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import {
    isVoucher,
    resolverTotalesUsuario as resolverTotalesConSaldoInicial,
    voucherMonto,
} from '@/app/services/referidos/totalesComisiones';

export { isVoucher, voucherMonto };

export interface Voucher {
    _id: string;
    referidoId: string;
    montoGanado: number;
    ciclo: number;
    fecha: string;
    status: 'pendiente' | 'pagado';
    motivo: string;
    estado?: boolean;
    commissionLevel?: unknown;
}

export interface UsuarioReferido {
    usuarioId: string;
    correo: string;
    saldoInicial: number;
    saldoActual: number;
    totalGenerado?: number;
    totalPagado: number;
    totalPendiente: number;
    vouchers: Voucher[];
    referidos?: ReferidoRelacion[];
}

export interface ReferidoRelacion {
    relacionId: string;
    usuarioId: string | null;
    correo: string;
    nombre?: string | null;
    telefono?: string | null;
    verificado: boolean;
    fechaRelacion: string;
    nivel?: number | null;
    nivelNombre?: string | null;
    porcentaje?: number | null;
    vouchers?: Voucher[];
    membresiaVigencia?: {
        estadoMembresia: boolean;
        fechaActivacion: string | null;
        fechaVencimiento: string | null;
        duracionVigenciaHoras: number | null;
        tipoPagoCodigo: string | null;
        vencida: boolean;
    } | null;
}

export interface ReferidosResponse {
    ok: boolean;
    esAdmin: boolean;
    usuarios: UsuarioReferido[];
}

export const isReferidoRelacion = (referido: ReferidoRelacion | null | undefined): referido is ReferidoRelacion =>
    Boolean(referido);

export const sanitizeReferidosResponse = (response: ReferidosResponse): ReferidosResponse => ({
    ...response,
    usuarios: (response?.usuarios ?? [])
        .filter(Boolean)
        .map((usuario) => ({
            ...usuario,
            vouchers: (usuario.vouchers ?? []).filter(isVoucher),
            referidos: (usuario.referidos ?? [])
                .filter(isReferidoRelacion)
                .map((referido) => ({
                    ...referido,
                    vouchers: (referido.vouchers ?? []).filter(isVoucher),
                })),
        })),
});

/** Totales del usuario. El panel de membresía no expone saldo inicial. */
export const resolverTotalesUsuario = (usuario: UsuarioReferido) => {
    const { saldoActual, totalGenerado, totalPagado, totalPendiente } = resolverTotalesConSaldoInicial(usuario);
    return { saldoActual, totalGenerado, totalPagado, totalPendiente };
};

export const sumarVouchers = (lista: Voucher[]): number =>
    lista.reduce((s, v) => s + voucherMonto(v), 0);

/** Orden por nivel de generación (jerarquía), luego por fecha de relación. No modifica la lista recibida. */
export const ordenarPorJerarquia = (referidos: ReferidoRelacion[]): ReferidoRelacion[] => {
    const list = [...referidos];
    list.sort((a, b) => {
        const na = a.nivel ?? 999;
        const nb = b.nivel ?? 999;
        if (na !== nb) return na - nb;
        return new Date(a.fechaRelacion).getTime() - new Date(b.fechaRelacion).getTime();
    });
    return list;
};

/** Membresías de referidos ya vencidas y las que vencen en los próximos 7 días. */
export const clasificarVigencias = (referidos: ReferidoRelacion[], ahora: number = Date.now()) => {
    const limite = ahora + 7 * 24 * 60 * 60 * 1000;
    const conVencimiento = referidos.filter(ref => ref.membresiaVigencia?.fechaVencimiento);
    return {
        vencidos: conVencimiento.filter(ref => new Date(ref.membresiaVigencia!.fechaVencimiento!).getTime() <= ahora),
        porVencer: conVencimiento.filter(ref => {
            const fecha = new Date(ref.membresiaVigencia!.fechaVencimiento!).getTime();
            return fecha > ahora && fecha <= limite;
        }).sort((a, b) => new Date(a.membresiaVigencia!.fechaVencimiento!).getTime() - new Date(b.membresiaVigencia!.fechaVencimiento!).getTime()),
    };
};

/** Identificadores de los referidos que tienen usuario. */
export const idsConUsuario = (referidos: ReferidoRelacion[]): Set<string> =>
    new Set(
        referidos
            .map((r) => normalizePublicIdForApi(r.usuarioId))
            .filter(Boolean),
    );

/** Comisiones cuyo referido no aparece en la lista. */
export const vouchersFueraDeLista = (vouchers: Voucher[], ids: Set<string>): Voucher[] =>
    vouchers.filter(
        (v) => !ids.has(normalizePublicIdForApi(v.referidoId)),
    );

/** Comisiones de un referido: las que trae la relación o, si no, las propias cuyo referidoId coincide. */
export const vouchersDelReferido = (ref: ReferidoRelacion, visibleVouchers: Voucher[]): Voucher[] => {
    if (ref.vouchers?.length) return ref.vouchers.filter(isVoucher);
    const uid = normalizePublicIdForApi(ref.usuarioId);
    if (!uid) return [];
    return visibleVouchers.filter(
        (v) => normalizePublicIdForApi(v.referidoId) === uid,
    );
};
