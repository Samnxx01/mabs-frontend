import { useWompiRetornoRedirect } from '@/app/hooks/checkout/useWompiRetornoRedirect';

/** Monta la coordinación de retorno; no produce interfaz visual. */
export default function WompiRetornoRedirect(): null {
  useWompiRetornoRedirect();
  return null;
}
