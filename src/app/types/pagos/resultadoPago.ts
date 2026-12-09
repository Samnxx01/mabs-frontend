/** Contratos compartidos del dominio; sin dependencias de presentacion ni efectos de runtime. */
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
