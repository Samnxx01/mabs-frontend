import { useAvisoBeneficioMembresia } from '@/app/hooks/membresia/useAvisoBeneficioMembresia';

/** Monta en toda la aplicación el aviso de membresía activada por beneficio. No pinta nada. */
export default function AvisoBeneficioMembresia(): null {
  useAvisoBeneficioMembresia();
  return null;
}
