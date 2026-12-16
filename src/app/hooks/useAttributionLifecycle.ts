import { useLayoutEffect, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { capturePublicAttributionFromSearch, getStoredPublicAttribution, getAttributionLinkCodeFromSearch } from '@/app/services/publicAttributionParams';
import { invalidateAttributionAttempt, isInvalidatedAttributionSearch, stripAttributionFromPath } from '@/app/services/attributionInvalidation';
import { isMembresiaReferidosPath } from '@/app/services/referralAttributionService';
import { getGovernedLoginPath, getGovernedRegisterPath, getGovernedPath, getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { esRetornoWompiEnSearch } from '@/app/utils/wompiRetornoRedirect';

function under(path: string, base: string): boolean {
  const clean = base.split('?')[0].replace(/\/+$/, '');
  return Boolean(clean) && (path === clean || path.startsWith(clean + '/'));
}
export function isAttributionFlowPath(path: string, context: Record<string, string>): boolean {
  if (under(path, getGovernedLoginPath()) || under(path, getGovernedRegisterPath())) return true;
  const sale = context.originType === 'producto' || context.flow === 'venta' || context.pipelineB === '1';
  if (!sale) return isMembresiaReferidosPath(path);
  return [getGovernedPublicHomePath(), getGovernedPath('tienda', { fallback: '/productos' }),
    '/productos', '/producto', '/carrito', '/checkout', '/public/render/productos',
    '/public/render/carrito', '/public/render/checkout', '/public/render/finalizar-compra',
  ].some(base => under(path, base));
}

/** La atribucion solo sobrevive mientras se navega dentro del proceso correspondiente. */
export function useAttributionLifecycle(): void {
  const location = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(() => {
    // El retorno bancario debe llegar primero al controlador de confirmacion.
    if (esRetornoWompiEnSearch(location.search)) return;
    const fullPath = location.pathname + location.search + location.hash;
    if (isInvalidatedAttributionSearch(location.search)) {
      const clean = stripAttributionFromPath(fullPath);
      if (clean !== fullPath) navigate(clean, { replace: true });
      return;
    }
    capturePublicAttributionFromSearch(location.search);
    // El resolver asincrono determina el pipeline y retira at/st al terminar.
    // Hasta entonces no interpretar el codigo corto como abandono de membresia.
    if (getAttributionLinkCodeFromSearch(location.search)) return;
    const context = getStoredPublicAttribution();
    if (!Object.keys(context).length) return;
    if (isAttributionFlowPath(location.pathname, context)) return;
    invalidateAttributionAttempt(location.search);
    toast.info('Saliste del proceso. Se invalid\u00f3 la atribuci\u00f3n de esta sesi\u00f3n.', { toastId: 'attribution-invalidated', autoClose: 5000 });
    const clean = stripAttributionFromPath(fullPath);
    if (clean !== fullPath) navigate(clean, { replace: true });
  }, [location.pathname, location.search, location.hash, navigate]);

  useEffect(() => {
    const cancel = (): void => {
      invalidateAttributionAttempt(location.search);
      toast.info('Proceso cancelado. Se invalid\u00f3 la atribuci\u00f3n de esta sesi\u00f3n.', { toastId: 'attribution-invalidated', autoClose: 5000 });
      navigate(getGovernedPublicHomePath(), { replace: true });
    };
    window.addEventListener('mabs:cancel-attribution', cancel);
    return () => window.removeEventListener('mabs:cancel-attribution', cancel);
  }, [location.search, navigate]);
}

export default function AttributionLifecycle(): null {
  useAttributionLifecycle();
  return null;
}
