import { normalizeMembershipPriceFromApi } from '@/app/utils/membershipPlanUtils';

/** Tipos, constantes y utilidades de MembershipPayment, separados del componente y de su hook. */
export type EstadoTx = 'aprobada' | 'pendiente' | 'rechazada';


export interface ResultadoPago {
    esRenovacion?: boolean;
    estado: EstadoTx;
    referencia?: string;
    monto?: number;
    moneda?: string;
    email?: string;
    /** ID de transacción en Wompi */
    transactionId?: string;
    referenciaPago?: string;
    ventaReferencia?: string;
    facturaId?: string;
    metodoPago?: string;
    /** Carrito de la secuencia de pago (no el carrito activo del navegador). */
    carritoId?: string;
    qr?: {
        id?: string | null;
        image: string;
        externalIdentifier?: string | null;
    };
}


export const normalizeMembershipPriceFromApiLegacy = normalizeMembershipPriceFromApi;


export const steps = [
    { title: 'Email', icon: '📧' },
    { title: 'Resumen', icon: '📋' },
    { title: 'Pago', icon: '💳' },
];
