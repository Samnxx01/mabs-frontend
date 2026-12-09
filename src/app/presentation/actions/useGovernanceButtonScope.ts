/**
 * @module
 * Carga el catálogo de botones de la sesión y lo vuelve a pedir cuando cambia ('governance-buttons-updated').
 * Movido tal cual desde GovernanceButtonScopeProvider. Vive en presentation porque usa el catálogo de gobernanza.
 */
import { useEffect, useMemo, useState } from 'react';
import { fetchGobernanzaBotonesCatalogo } from '@/app/presentation/pages/admin/gobernanza/gobernanzaModuloService';
import { ALCANCE_SIN_CONFIGURAR, resolverAlcanceBotones } from '@/app/services/gobernanza/alcanceBotones';
import type { ActionId } from './types';

type ScopeState = {
  configured: boolean;
  configuredIds: ActionId[];
  allowedIds: ActionId[];
};

/** Alcance vigente y la lista de acciones permitidas (indefinida si no hay catálogo). */
export function useGovernanceButtonScope(revision?: string) {
  const [scope, setScope] = useState<ScopeState>(ALCANCE_SIN_CONFIGURAR as ScopeState);

  useEffect(() => {
    let active = true;
    const load = (): void => { void fetchGobernanzaBotonesCatalogo()
      .then((buttons) => {
        if (!active) return;
        setScope(resolverAlcanceBotones(buttons) as ScopeState);
      })
      .catch(() => {
        if (active) setScope(ALCANCE_SIN_CONFIGURAR as ScopeState);
      }); };
    load();
    window.addEventListener('governance-buttons-updated', load);
    return () => {
      active = false;
      window.removeEventListener('governance-buttons-updated', load);
    };
  }, [revision]);

  const allowedActionIds = useMemo(
    () => scope.configured ? scope.allowedIds : undefined,
    [scope],
  );

  return { scope, allowedActionIds };
}
