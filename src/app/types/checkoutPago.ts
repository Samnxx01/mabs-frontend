/** Contratos de entrada y QR del checkout de productos. */
export interface CartPaymentInfo {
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
  phoneNumber?: string;
  fullName?: string;
  pseUserType?: '0' | '1' | '';
  pseLegalIdType?: 'CC' | 'CE' | 'NIT' | '';
  pseLegalId?: string;
  pseFinancialInstitution?: string;
}

export interface QrPagoWompi {
  id: string | null;
  image: string;
  externalIdentifier: string | null;
}

