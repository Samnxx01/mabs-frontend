import type { BeneficioMembresiaPago } from '@/app/services/brandingWidget';

/** Datos personales que recoge el paso 0 del flujo de pago. */
export interface PersonalInfo {
  email: string;
}

/** Datos de pago que recogen los formularios dinámicos del paso 2 según el método elegido. */
export interface PaymentInfo {
  paymentMethod: 'nequi' | 'card' | 'pse' | 'qr' | '';
  metodoPagoCodigo?: string;
  metodoPagoEtiqueta?: string;
  cardType?: 'credit' | 'debit';
  nequiPhone?: string;
  cardNumber?: string;
  cardName?: string;
  expiryDate?: string;
  cvv?: string;
  installments?: number;
  pseUserType?: '0' | '1' | '';
  pseLegalIdType?: 'CC' | 'CE' | 'NIT' | '';
  pseLegalId?: string;
  pseFinancialInstitution?: string;
  fullName?: string;
  phoneNumber?: string;
}

/** Estado completo del formulario de pago que administra el contenedor (pantalla de membresía o checkout). */
export interface FormData {
  personalInfo: PersonalInfo;
  paymentInfo: PaymentInfo;
}

/** Sección del formulario a la que pertenece un campo. */
export type SeccionFormulario = 'personalInfo' | 'paymentInfo';

/** Escribe un campo del formulario del contenedor. */
export type CambiarCampoFormulario = (section: SeccionFormulario, field: string, value: unknown) => void;

/** Propiedades públicas del componente de contenido por paso. */
export interface MembershipStepContentProps {
  step: number;
  formData: FormData;
  handleFormChange: CambiarCampoFormulario;
  MEMBERSHIP_PRICE: number | null;
  EMAIL_READ_ONLY?: boolean;
  MEMBERSHIP_NOMBRE?: string;
  BENEFICIOS_PLAN?: string[];
  TIPO_PAGO?: string;
  METODO_PAGO_CODIGO?: string;
  MONEDA?: string;
  BENEFICIOS_PAGO?: BeneficioMembresiaPago[];
  token: string;
  contextoPago?: 'MEMBRESIA' | 'PRODUCTO';
  carritoId?: string;
}
