import { getNavigationHash } from '@/app/router/navegacionPrivada';
import { type CheckoutNavigationState } from '@/app/services/checkoutNavigation';

/** Tipos, constantes y utilidades de Checkout, separados del componente y de su hook. */
export function extraerParamsRetornoWompi(search: string): {
  transactionId: string;
  reference: string;
} {
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(
    typeof window !== 'undefined' && getNavigationHash().startsWith('#')
      ? getNavigationHash().slice(1)
      : '',
  );
  const pick = (key: string): string =>
    String(params.get(key) || hashParams.get(key) || '').trim();

  return {
    transactionId: pick('id') || pick('transaction_id') || pick('transactionId'),
    /** Solo `reference` de Wompi; `ref` es JWT de atribución referidos/Pipeline B. */
    reference: pick('reference'),
  };
}


export const STEPS = ['Revisión del Pedido', 'Pago', 'Confirmación'];


export interface StepperProps { activeStep: number }


export type CheckoutLocationState = CheckoutNavigationState;
