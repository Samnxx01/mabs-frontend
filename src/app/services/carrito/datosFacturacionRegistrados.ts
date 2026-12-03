/** Payload de facturación del comprador desde la página del carrito (§ Componentes sin lógica). */
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';

/** Marca los datos como el tercero registrado del comprador (no como un tercero alterno de una sola factura). */
export const comoTerceroRegistrado = <T extends DatosFacturacionInvitado>(datos: T): T & { esTerceroAlterno: false } =>
  ({ ...datos, esTerceroAlterno: false as const });
