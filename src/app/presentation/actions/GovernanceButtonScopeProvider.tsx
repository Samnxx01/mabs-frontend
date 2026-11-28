import React from 'react';
import { GovernanceButtonProvider } from './GovernedButton';
import { useGovernanceButtonScope } from './useGovernanceButtonScope';

/**
 * Resuelve una sola vez el alcance de botones para la sesión administrativa.
 * Si el catálogo aún no está parametrizado o el servicio falla, mantiene
 * compatibilidad y no bloquea la aplicación.
 */
export function GovernanceButtonScopeProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const { scope, allowedActionIds } = useGovernanceButtonScope();

  return (
    <GovernanceButtonProvider
      configuredActionIds={scope.configured ? scope.configuredIds : undefined}
      allowedActionIds={allowedActionIds}
      fallback="allow"
      deniedBehavior="hide"
    >
      {children}
    </GovernanceButtonProvider>
  );
}
