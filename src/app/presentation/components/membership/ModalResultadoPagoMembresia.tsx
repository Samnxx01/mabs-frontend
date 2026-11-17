import React from 'react';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, XCircle, Receipt, ArrowRightCircle, RefreshCw, X } from 'lucide-react';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
import type { ResultadoPago } from '@/app/presentation/pages/membresia/MembershipPayment';
type EstadoTx = ResultadoPago['estado'];

interface ModalResultadoProps {
    resultado: ResultadoPago;
    onIrAMabs: () => void;
    onRefresh?: () => Promise<void>;
    isRefreshing?: boolean;
    onClose: () => void;
}

const MODAL_CONFIG: Record<EstadoTx, {
    icon: React.ReactNode;
    titulo: string;
    descripcion: string;
    iconBg: string;
    iconColor: string;
    titleColor: string;
}> = {
    aprobada: {
        icon: <CheckCircle2 className="w-10 h-10" />,
        titulo: '¡Pago exitoso!',
        descripcion: 'Tu membresía MABS ha sido activada. Revisa tu correo para los detalles de acceso.',
        iconBg: 'bg-secondary/25',
        iconColor: 'text-secondary-foreground',
        titleColor: 'text-secondary-foreground',
    },
    pendiente: {
        icon: <Clock className="w-10 h-10" />,
        titulo: 'Pago en verificación',
        descripcion: 'Tu transacción está siendo procesada. Te notificaremos por correo cuando tu membresía esté activa.',
        iconBg: 'bg-accent/25',
        iconColor: 'text-accent-foreground',
        titleColor: 'text-accent-foreground',
    },
    rechazada: {
        icon: <XCircle className="w-10 h-10" />,
        titulo: 'Pago no procesado',
        descripcion: 'No pudimos completar tu transacción. Verifica tu método de pago e inténtalo de nuevo.',
        iconBg: 'bg-destructive/15',
        iconColor: 'text-destructive',
        titleColor: 'text-destructive',
    },
};

export default function ModalResultado({ resultado, onIrAMabs, onRefresh, isRefreshing = false, onClose }: ModalResultadoProps) {
    usePagosMembresiaRealtime(async () => { await onRefresh?.(); }, resultado.estado === 'pendiente');
    const cfg = MODAL_CONFIG[resultado.estado];

    const formatCurrency = (amount: number, moneda = 'COP') =>
        new Intl.NumberFormat('es-CO', {
            style: 'currency', currency: moneda, minimumFractionDigits: 0,
        }).format(amount);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-button/60 backdrop-blur-sm p-4">
            <div
                className="relative bg-background rounded-2xl shadow-2xl border border-border/40 w-full max-w-md animate-in fade-in-0 zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar resultado del pago"
                    className="absolute right-4 top-4 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                    <X className="h-5 w-5" />
                </button>

                {/* Ícono + título */}
                <div className="flex flex-col items-center pt-10 pb-6 px-8 text-center">
                    <div className={`w-20 h-20 rounded-full ${cfg.iconBg} flex items-center justify-center mb-5 ${cfg.iconColor}`}>
                        {cfg.icon}
                    </div>
                    <h2 className={`text-2xl font-bold mb-2 ${cfg.titleColor}`}>{cfg.titulo}</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">{resultado.esRenovacion && resultado.estado === 'aprobada' ? 'Tu membresia fue renovada. Conservas tu cuenta y tu referido.' : cfg.descripcion}</p>
                </div>

                {resultado.estado === 'pendiente' && resultado.qr?.image && (
                    <div className="mx-8 mb-6 rounded-xl border border-border/50 bg-white p-4 text-center">
                        <p className="mb-3 text-sm font-semibold text-foreground">Escanea este QR para pagar</p>
                        <ImagenDinamica
                            src={resultado.qr.image.startsWith('data:')
                                ? resultado.qr.image
                                : `data:image/svg+xml;base64,${resultado.qr.image}`}
                            alt="Código QR de pago Wompi"
                            className="mx-auto h-56 w-56 max-w-full object-contain"
                        />
                        <p className="mt-3 text-xs text-muted-foreground">
                            La confirmación se actualizará automáticamente.
                        </p>
                    </div>
                )}

                {/* Voucher con detalles */}
                {(resultado.referencia || resultado.monto || resultado.email) && (
                    <div className="mx-8 mb-6 rounded-xl border border-border/50 bg-muted/30 overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/40 bg-muted/50">
                            <Receipt className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                                Detalles de la transacción
                            </span>
                        </div>
                        <div className="divide-y divide-border/30">
                            {resultado.email && (
                                <div className="flex justify-between items-center px-4 py-2.5">
                                    <span className="text-xs text-muted-foreground">Correo</span>
                                    <span className="text-xs font-medium text-foreground truncate max-w-[180px]">
                                        {resultado.email}
                                    </span>
                                </div>
                            )}
                            {resultado.referencia && (
                                <div className="flex justify-between items-center px-4 py-2.5">
                                    <span className="text-xs text-muted-foreground">Referencia</span>
                                    <span className="text-xs font-mono font-medium text-foreground">
                                        {resultado.referencia}
                                    </span>
                                </div>
                            )}
                            {resultado.monto && resultado.monto > 0 && (
                                <div className="flex justify-between items-center px-4 py-2.5">
                                    <span className="text-xs text-muted-foreground">Monto</span>
                                    <span className="text-xs font-bold text-foreground">
                                        {formatCurrency(resultado.monto, resultado.moneda)}
                                    </span>
                                </div>
                            )}
                            <div className="flex justify-between items-center px-4 py-2.5">
                                <span className="text-xs text-muted-foreground">Estado</span>
                                <span className={`text-xs font-semibold capitalize ${cfg.titleColor}`}>
                                    {resultado.estado}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Única salida del modal */}
                <div className="px-8 pb-8 flex flex-col gap-3">
                    {resultado.estado === 'pendiente' && onRefresh && (
                        <Button
                            variant="outline"
                            onClick={onRefresh}
                            disabled={isRefreshing}
                            className="w-full gap-2"
                        >
                            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                            {isRefreshing ? 'Verificando...' : 'Verificar estado'}
                        </Button>
                    )}
                    <Button onClick={onIrAMabs} className="w-full gap-2 font-semibold" size="lg">
                        Ir a Mabs
                        <ArrowRightCircle className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

