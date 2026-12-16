/** Contrato compartido del resultado de pago de membresias y carrito. */
export type EstadoTx = 'aprobada' | 'pendiente' | 'rechazada';


export interface ResultadoPago {
    tiemposPagoWompi?: import('@/app/services/tiemposWompiService').TiemposPagoWompi;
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
