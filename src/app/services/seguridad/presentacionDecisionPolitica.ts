/** Texto y estilo con que se muestra el resultado de simular una política runtime. */
export type DecisionSimulada = { decision?: string; permitido?: boolean };

/**
 * @param decision Respuesta de la simulación.
 * @returns Variante de la insignia y texto visible.
 */
export function presentarDecisionPolitica(decision: DecisionSimulada): {
  variante: 'secondary' | 'default' | 'outline';
  texto: string;
} {
  const variante = decision.decision === 'DENY' ? 'secondary' : decision.permitido ? 'default' : 'outline';
  const texto = decision.decision === 'DENY'
    ? 'Denegado'
    : decision.decision === 'ALLOW' || decision.permitido
      ? 'Permitido'
      : decision.decision === 'SIN_POLITICA'
        ? 'Sin política (fallback legacy)'
        : 'No aplica';
  return { variante, texto };
}
