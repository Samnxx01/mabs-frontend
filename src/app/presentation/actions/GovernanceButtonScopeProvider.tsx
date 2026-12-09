import React from 'react';
import { GovernanceButtonProvider } from './GovernedButton';
import { useGovernanceButtonScope } from './useGovernanceButtonScope';

/**
 * Resuelve una sola vez el alcance de botones para la sesión administrativa.
 * Si el catálogo aún no está parametrizado o el servicio falla, mantiene
 * compatibilidad y no bloquea la aplicación.
 */
export function GovernanceButtonScopeProvider({ children, revision }: {
  children: React.ReactNode;
  /** Al cambiar (p. ej. la ruta) se vuelve a leer el catálogo sin desmontar ni perder el alcance vigente. */
  revision?: string;
}): React.ReactElement {
  const { scope, allowedActionIds } = useGovernanceButtonScope(revision);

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
