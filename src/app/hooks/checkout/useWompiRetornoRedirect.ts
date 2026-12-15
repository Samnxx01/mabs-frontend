import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  buildRutaCheckoutRetornoWompi,
  esRetornoWompiEnSearch,
  esRutaCheckoutConfirmacion,
  esRetornoMembresiaWompi,
  esRutaMembresiaWompi,
  buildRutaMembresiaRetornoWompi,
} from '@/app/utils/wompiRetornoRedirect';


/** Conserva las decisiones y el orden de redirección del retorno de Wompi. */
export function useWompiRetornoRedirect(): void {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!esRetornoWompiEnSearch(location.search)) return;
    if (esRetornoMembresiaWompi(location.search) || esRutaMembresiaWompi(location.pathname)) {
      if (!esRutaMembresiaWompi(location.pathname)) navigate(buildRutaMembresiaRetornoWompi(location.search), { replace: true });
      return;
    }
    if (esRutaCheckoutConfirmacion(location.pathname)) return;

    navigate(buildRutaCheckoutRetornoWompi(location.search), { replace: true });
  }, [location.pathname, location.search, navigate]);

}
