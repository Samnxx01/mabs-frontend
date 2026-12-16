import type { CartPaymentInfo, QrPagoWompi } from '@/app/types/checkoutPago';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import type { ResultadoPago } from '@/app/types/resultadoPago';
import { wompiStatusToEstadoPago } from '@/app/utils/wompiPaymentStatus';

/** Transformaciones de pago sin efectos React, transporte HTTP ni almacenamiento. */
export function extraerQrPago(data: any): QrPagoWompi | null {
  const qr = data?.qr;
  const extra = data?.transaccion?.payment_method?.extra || data?.payment_method?.extra || {};
  const image = String(qr?.image || extra?.qr_image || '').trim();
  if (!image) return null;
  return {
    id: String(qr?.id || extra?.qr_id || '').trim() || null,
    image,
    externalIdentifier: String(qr?.externalIdentifier || extra?.external_identifier || '').trim() || null,
  };
}

/** Solo hay pago Nequi/tarjeta en curso si Wompi ya registró una transacción (no basta la referencia del checkout). */
export function tieneTransaccionWompiEnCurso(
  consulta: { transactionId?: string | null } | null | undefined,
): boolean {
  return Boolean(String(consulta?.transactionId || '').trim());
}

export const buildInitialPaymentFromFacturacion = (
  datos: DatosFacturacionInvitado | null,
): CartPaymentInfo => {
  if (!datos) {
    return { paymentMethod: '' };
  }
  const nombre =
    datos.tipoPersona === 'NATURAL'
      ? datos.nombreCompleto
      : datos.razonSocial;
  return {
    paymentMethod: '',
    nequiPhone: datos.telefono?.replace(/\D/g, '').slice(0, 10) || '',
    phoneNumber: datos.telefono?.replace(/\D/g, '').slice(0, 10) || '',
    fullName: nombre || '',
    cardName: nombre?.toUpperCase() || '',
    pseLegalId: datos.numeroDocumento || '',
    pseLegalIdType:
      datos.tipoDocumento?.toUpperCase().includes('NIT') ? 'NIT' : 'CC',
    pseUserType: datos.tipoPersona === 'JURIDICA' ? '1' : '0',
  };
};

export function mapConsultaAResultado(
  consulta: {
    status?: string;
    carritoEstado?: string | null;
    carritoId?: string | null;
    reference?: string;
    ventaReferencia?: string | null;
    facturaId?: string | null;
    transactionId?: string | null;
    amount_in_cents?: number | null;
  },
  email: string,
  metodoPago: string,
): ResultadoPago {
  const wompiStatus = String(consulta?.status || 'PENDING');
  const estado = wompiStatusToEstadoPago(wompiStatus);
  const referenciaPago = String(consulta?.reference || '');
  const ventaReferencia = String(consulta?.ventaReferencia || '');
  const facturaId = String(consulta?.facturaId || '');
  const monto =
    consulta?.amount_in_cents != null
      ? Number(consulta.amount_in_cents) / 100
      : undefined;

  return {
    estado,
    referencia: ventaReferencia || referenciaPago,
    monto,
    moneda: 'COP',
    email,
    transactionId: String(consulta?.transactionId || ''),
    referenciaPago,
    ventaReferencia,
    facturaId,
    metodoPago,
    carritoId: String(consulta?.carritoId || '').trim() || undefined,
  };
}


