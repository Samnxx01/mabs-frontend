/** Navegacion 404: resuelve el inicio gobernado al pulsar el boton. */
import { useNavigate } from 'react-router-dom';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';
export function useNotFoundPublico() {
  const navigate = useNavigate();
  return { irAlInicio: () => navigate(getGovernedPublicHomePath(), { replace: true }) };
}
