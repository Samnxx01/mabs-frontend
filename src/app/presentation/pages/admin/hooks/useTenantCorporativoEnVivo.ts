import { useTenantCorporativo } from '@/app/hooks/useTenantCorporativo';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';

/**
 * Consola de Tenant Corporativo con actualización en vivo: agrega la escucha de cambios corporativos y de
 * gobernanza (roles, niveles, acciones) sin mezclarla con la lógica de la consola.
 * @returns Lo mismo que `useTenantCorporativo`.
 */
export function useTenantCorporativoEnVivo() {
  const consola = useTenantCorporativo();
  useCorporativoRealtime(() => consola.recargarEnSilencio(), ['catalogos', 'perfil', 'representantes', 'sociedades']);
  useGobernanzaRealtime(() => consola.recargarEnSilencio());
  return consola;
}
