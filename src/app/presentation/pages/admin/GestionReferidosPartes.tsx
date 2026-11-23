import React from 'react';
import { formatUserDisplayLabel, isOpaqueDocumentId, resolveEntityPublicId } from '@/app/utils/entityPublicId';

/** Tipos, utilidades y piezas auxiliares de GestionReferidos, separados del componente. */
export interface Voucher {
    _id: string;
    referidoId: string;
    referidoCorreo?: string | null;
    referidoNombre?: string | null;
    referidoApellido?: string | null;
    montoGanado: number;
    ciclo: number;
    fecha: string;
    status: 'pendiente' | 'pagado';
    motivo: string;
    commissionlevel?: string;
}

export interface UsuarioReferido {
    usuarioId: string;
    correo: string;
    nombre?: string;
    saldoInicial: number;
    saldoActual: number;
    totalGenerado?: number;
    totalPagado: number;
    totalPendiente: number;
    vouchers: Voucher[];
}

export interface ReferidosResponse {
    ok: boolean;
    esAdmin: boolean;
    usuarios: UsuarioReferido[];
}

export const isVoucher = (voucher: Voucher | null | undefined): voucher is Voucher => Boolean(voucher);

export const sanitizeReferidosResponse = (response: ReferidosResponse): ReferidosResponse => ({
    ...response,
    usuarios: (response?.usuarios ?? [])
        .filter(Boolean)
        .map((usuario) => ({
            ...usuario,
            vouchers: (usuario.vouchers ?? []).filter(isVoucher),
        })),
});

export interface UserDetail {
    _id: string;
    correo: string;
    nombre?: string;
    apellido?: string;
}

export interface VoucherDetail extends Voucher {
    usuarioPropietario?: UserDetail;
    usuarioReferido?: UserDetail;
}

export interface ReferralChainNode {
    usuarioId: string;
    correo: string;
    nombre?: string;
    isOrigen: boolean;
    isDestino: boolean;
    isCurrent: boolean;
}

export const voucherMonto = (voucher: Voucher | null | undefined): number => Number(voucher?.montoGanado) || 0;

export const totalesDesdeVouchers = (vouchers: Array<Voucher | null | undefined>) => {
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

export const resolverTotalesUsuario = (usuario: UsuarioReferido) => {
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

export const DetailBox = ({ icon, label, value, mono = false }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    mono?: boolean;
}) => (
    <div className="p-3 bg-muted/30 rounded-lg space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
            {icon}
            <span className="text-xs font-medium uppercase">{label}</span>
        </div>
        <p className={`text-sm font-semibold text-foreground ${mono ? 'font-mono' : ''} truncate`}>
            {value}
        </p>
    </div>
);

export const ReferralChain = ({ chain }: { chain: ReferralChainNode[] }) => {
    if (chain.length === 0) return null;

    return (
        <div className="relative">
            {/* LÃ­nea vertical continua de fondo */}
            <div className="absolute left-[17px] top-5 bottom-5 w-px bg-border/50 z-0" />

            <div className="space-y-1.5 relative z-10">
                {chain.map((node, index) => {
                    const label = node.isOrigen
                        ? 'Referidor'
                        : node.isDestino
                            ? 'Beneficiario'
                            : `Nivel ${index}`;

                    return (
                        <div key={`${node.usuarioId}-${index}`} className="flex items-center gap-3">
                            {/* Burbuja numerada con ring para "levantar" del fondo */}
                            <div
                                className={`
                                    w-[34px] h-[34px] rounded-full flex items-center justify-center
                                    text-xs font-bold flex-shrink-0 ring-2 ring-card
                                    ${node.isDestino
                                        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                                        : node.isOrigen
                                            ? 'bg-success text-button-foreground shadow-sm shadow-success/30'
                                            : 'bg-muted-foreground/15 text-muted-foreground'
                                    }
                                `}
                            >
                                {index + 1}
                            </div>

                            {/* Tarjeta del nodo */}
                            <div
                                className={`
                                    flex-1 flex items-center justify-between px-3 py-2 rounded-lg border min-w-0
                                    ${node.isDestino
                                        ? 'bg-primary/5 border-primary/20'
                                        : node.isOrigen
                                            ? 'bg-success/10 dark:bg-success/20 border-success/20 dark:border-success'
                                            : 'bg-background border-border/50'
                                    }
                                `}
                            >
                                <div className="min-w-0 flex-1 mr-2">
                                    <p className="text-sm font-medium text-foreground truncate leading-snug">
                                        {formatUserDisplayLabel({
                                            nombre: node.nombre,
                                            correo: isOpaqueDocumentId(node.correo) ? null : node.correo,
                                            fallback: 'Usuario no identificado',
                                        })}
                                    </p>
                                    {node.nombre && node.correo && !isOpaqueDocumentId(node.correo) ? (
                                        <p className="text-[11px] text-muted-foreground truncate">{node.correo}</p>
                                    ) : null}
                                </div>

                                <span
                                    className={`
                                        flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border
                                        ${node.isDestino
                                            ? 'bg-primary/10 text-primary border-primary/25'
                                            : node.isOrigen
                                                ? 'bg-success/10 dark:bg-success/30 text-success-foreground dark:text-success-foreground border-success/30 dark:border-success'
                                                : 'bg-muted/60 text-muted-foreground border-border/60'
                                        }
                                    `}
                                >
                                    {label}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export const cacheUserDetail = (
    cache: Map<string, UserDetail>,
    user: { _id?: string; iud?: string; id?: string; correo?: string; nombre?: string; apellido?: string }
): void => {
    const detail: UserDetail = {
        _id: resolveEntityPublicId(user),
        correo: user.correo,
        nombre: user.nombre,
        apellido: user.apellido,
    };
    const keys = new Set(
        [user.iud, user._id, user.id, detail._id].map((v) => String(v || '').trim()).filter(Boolean)
    );
    keys.forEach((key) => cache.set(key, detail));
};

export const resolveNodeCorreo = (
    usuarioId: string,
    usuario: UsuarioReferido | undefined,
    hints: {
        referidoId: string;
        referidoCorreo?: string | null;
        referidoNombre?: string | null;
        propietarioId: string;
        propietarioCorreo?: string;
        propietarioNombre?: string | null;
    }
): string => {
    if (usuario?.correo) return usuario.correo;
    if (usuarioId === hints.referidoId && hints.referidoCorreo) return hints.referidoCorreo;
    if (usuarioId === hints.propietarioId && hints.propietarioCorreo) return hints.propietarioCorreo;
    if (isOpaqueDocumentId(usuarioId)) return 'Correo no disponible';
    return usuarioId;
};

export const resolveNodeNombre = (
    usuarioId: string,
    usuario: UsuarioReferido | undefined,
    hints: {
        referidoId: string;
        referidoNombre?: string | null;
        propietarioId: string;
        propietarioNombre?: string | null;
    }
): string | undefined => {
    if (usuario?.nombre) return usuario.nombre;
    if (usuarioId === hints.referidoId && hints.referidoNombre) return hints.referidoNombre;
    if (usuarioId === hints.propietarioId && hints.propietarioNombre) return hints.propietarioNombre;
    return undefined;
};

export const buildReferralChain = (
    voucherReferidoId: string,
    propietarioId: string,
    allUsuarios: UsuarioReferido[],
    hints: {
        referidoCorreo?: string | null;
        referidoNombre?: string | null;
        propietarioCorreo?: string;
        propietarioNombre?: string | null;
    } = {}
): ReferralChainNode[] => {
    const userMap = new Map<string, UsuarioReferido>();
    allUsuarios.forEach((u) => userMap.set(u.usuarioId, u));

    const correoHints = {
        referidoId: voucherReferidoId,
        referidoCorreo: hints.referidoCorreo,
        referidoNombre: hints.referidoNombre,
        propietarioId,
        propietarioCorreo: hints.propietarioCorreo,
        propietarioNombre: hints.propietarioNombre,
    };

    const findUpstream = (targetId: string): string | null => {
        for (const u of allUsuarios) {
            for (const v of (u.vouchers ?? []).filter(isVoucher)) {
                if (v.referidoId === targetId) return u.usuarioId;
            }
        }
        return null;
    };

    const upstreamChain: string[] = [];
    let current: string | null = voucherReferidoId;
    const visited = new Set<string>();

    while (current && !visited.has(current)) {
        visited.add(current);
        upstreamChain.unshift(current);
        current = findUpstream(current);
        if (upstreamChain.length > 20) break;
    }

    const chainIds = Array.from(new Set([...upstreamChain, propietarioId]));

    return chainIds.map((id, index) => {
        const u = userMap.get(id);
        const correo = resolveNodeCorreo(id, u, correoHints);
        const nombre = resolveNodeNombre(id, u, correoHints);
        return {
            usuarioId: id,
            correo,
            nombre,
            isOrigen: index === 0,
            isDestino: index === chainIds.length - 1,
            isCurrent: id === voucherReferidoId,
        };
    });
};
