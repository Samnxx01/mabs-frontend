/**
 * @module
 * Alcance de botones gobernados de la sesión a partir del catálogo. Movido tal cual desde GovernanceButtonScopeProvider.
 */

export interface BotonGobernado {
  buttonId?: unknown;
  estado?: boolean | null;
  disponible?: boolean | null;
}

export interface AlcanceBotones {
  configured: boolean;
  configuredIds: string[];
  allowedIds: string[];
}

/** Sin catálogo parametrizado no se bloquea nada. */
export const ALCANCE_SIN_CONFIGURAR: AlcanceBotones = { configured: false, configuredIds: [], allowedIds: [] };

/** Configurados: botones activos; permitidos: además disponibles para la sesión. */
export const resolverAlcanceBotones = (buttons: BotonGobernado[]): AlcanceBotones => {
  if (buttons.length === 0) return ALCANCE_SIN_CONFIGURAR;
  const allowedIds = buttons
    .filter((button) => button.estado !== false && button.disponible !== false)
    .map((button) => String(button.buttonId || '').trim())
    .filter(Boolean);
  const configuredIds = buttons
    .filter((button) => button.estado !== false)
    .map((button) => String(button.buttonId || '').trim())
    .filter(Boolean);
  return { configured: true, configuredIds: [...new Set(configuredIds)], allowedIds: [...new Set(allowedIds)] };
};
