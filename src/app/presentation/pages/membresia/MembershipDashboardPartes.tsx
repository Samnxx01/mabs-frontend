import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, X } from 'lucide-react';

/** Tipos, utilidades y piezas auxiliares de MembershipDashboard, separados del componente. */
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

export const isVoucher = (voucher: Voucher | null | undefined): voucher is Voucher => Boolean(voucher);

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

export type EstadoTx = 'aprobada' | 'pendiente' | 'rechazada';

export interface BannerConfig {
    icon: React.ReactNode;
    titulo: string;
    descripcion: string;
    bg: string;
    border: string;
    iconColor: string;
    titleColor: string;
}

export const BANNER_CONFIG: Record<EstadoTx, BannerConfig> = {
    aprobada: {
        icon: <CheckCircle2 className="w-6 h-6 shrink-0" />,
        titulo: '¡Membresía activada exitosamente!',
        descripcion: 'Tu pago fue procesado. Ya tienes acceso a todos los beneficios MABS. Revisa tu correo para los detalles.',
        bg: 'bg-secondary/20',
        border: 'border-secondary/40',
        iconColor: 'text-secondary-foreground',
        titleColor: 'text-secondary-foreground',
    },
    pendiente: {
        icon: <Clock className="w-6 h-6 shrink-0" />,
        titulo: 'Pago en verificación',
        descripcion: 'Tu transacción está siendo procesada. Te notificaremos por correo cuando tu membresía esté activa.',
        bg: 'bg-accent/15',
        border: 'border-accent/30',
        iconColor: 'text-accent-foreground',
        titleColor: 'text-accent-foreground',
    },
    rechazada: {
        icon: <XCircle className="w-6 h-6 shrink-0" />,
        titulo: 'Pago no procesado',
        descripcion: 'No pudimos completar tu transacción. Verifica tu método de pago e inténtalo de nuevo.',
        bg: 'bg-destructive/10',
        border: 'border-destructive/25',
        iconColor: 'text-destructive',
        titleColor: 'text-destructive',
    },
};

export function BannerTransaccion() {
    const [params, setParams] = useSearchParams();
    const [visible, setVisible] = useState(false);

    const rawEstado = params.get('estado');
    const estado: EstadoTx | null =
        rawEstado === 'aprobada' || rawEstado === 'pendiente' || rawEstado === 'rechazada'
            ? rawEstado : null;

    const referencia = params.get('referencia') ?? params.get('ref') ?? '';
    const monto = params.get('monto') ?? '';
    const moneda = params.get('moneda') ?? '';

    useEffect(() => {
        if (estado) {
            const t = setTimeout(() => setVisible(true), 60);
            return () => clearTimeout(t);
        }
    }, [estado]);

    const cerrar = () => {
        setVisible(false);
        setTimeout(() => {
            params.delete('estado');
            params.delete('referencia');
            params.delete('ref');
            params.delete('monto');
            params.delete('moneda');
            setParams(params, { replace: true });
        }, 300);
    };

    if (!estado) return null;

    const cfg = BANNER_CONFIG[estado];

    return (
        <div
            className={`
                rounded-xl border px-5 py-4 transition-all duration-300
                ${cfg.bg} ${cfg.border}
                ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
            `}
        >
            <div className="flex items-start gap-4">
                {/* Ícono */}
                <span className={cfg.iconColor}>{cfg.icon}</span>

                {/* Contenido */}
                <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${cfg.titleColor}`}>{cfg.titulo}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{cfg.descripcion}</p>

                    {/* Detalles de la transacción */}
                    {(referencia || monto) && (
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                            {referencia && (
                                <span className="text-xs text-muted-foreground">
                                    Ref.{' '}
                                    <span className="font-mono font-medium text-foreground">{referencia}</span>
                                </span>
                            )}
                            {monto && (
                                <span className="text-xs text-muted-foreground">
                                    Monto{' '}
                                    <span className="font-medium text-foreground">
                                        {moneda ? `${moneda} ` : ''}
                                        {Number(monto).toLocaleString('es-CO')}
                                    </span>
                                </span>
                            )}
                        </div>
                    )}

                    {/* CTA si fue rechazada */}
                    {estado === 'rechazada' && (
                        <p className="mt-2 text-xs text-muted-foreground">
                            ¿Necesitas ayuda?{' '}
                            <a href="mailto:soporte@mabs.com" className="text-primary hover:underline font-medium">
                                Contacta soporte
                            </a>
                        </p>
                    )}
                </div>

                {/* Cerrar */}
                <button
                    onClick={cerrar}
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0 mt-0.5"
                    title="Cerrar"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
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
    const totalPendiente =
        Number(usuario.totalPendiente ?? usuario.saldoActual ?? desdeVouchers.totalPendiente) || 0;
    const totalPagado = Number(usuario.totalPagado ?? desdeVouchers.totalPagado) || 0;
    const totalGenerado =
        Number(usuario.totalGenerado ?? desdeVouchers.totalGenerado) || totalPendiente + totalPagado;
    return {
        saldoActual: totalPendiente,
        totalGenerado,
        totalPagado,
        totalPendiente,
    };
};
