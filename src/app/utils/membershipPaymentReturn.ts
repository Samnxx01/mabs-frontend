const KEY = 'mabs-membership-payment-return';
const MAX_AGE = 24 * 60 * 60 * 1000;

export interface MembershipPaymentReturn {
  token: string;
  reference: string;
  email: string;
  metodoPago: 'nequi' | 'card' | 'pse' | 'qr' | '';
  compraConSesion: boolean;
  createdAt: number;
}

export function persistMembershipPaymentReturn(data: Omit<MembershipPaymentReturn, 'createdAt'>): void {
  if (!data.reference || !data.token) return;
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...data, createdAt: Date.now() })); } catch { /* El pago no depende del almacenamiento. */ }
}

/** Solo restaura contexto; el estado del pago se vuelve a consultar al backend. */
export function readMembershipPaymentReturn(search: string): MembershipPaymentReturn | null {
  const params = new URLSearchParams(search);
  if (params.get('flow') !== 'membresia' || params.get('wompi') !== 'retorno') return null;
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (!value || typeof value.reference !== 'string' || typeof value.token !== 'string'
      || typeof value.email !== 'string' || !['nequi', 'card', 'pse', 'qr', ''].includes(value.metodoPago)
      || typeof value.compraConSesion !== 'boolean' || !Number.isFinite(value.createdAt)
      || Date.now() - value.createdAt > MAX_AGE || value.createdAt > Date.now()) return null;
    if (params.get('reference') && params.get('reference') !== value.reference) return null;
    return value;
  } catch { return null; }
}
