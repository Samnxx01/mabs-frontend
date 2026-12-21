/**
 * La herencia base de un SuperAdmin se concede al tenant: su `usuarioId` y `rolId` son los de quien la guardó, no los
 * de quien la recibe. Las que nacen de una regla (`heredaGlobal` o `fuente`) sí están a nombre de un usuario del tenant.
 */
export function esHerenciaBaseSa(herencia: unknown): boolean {
  const { fuenteHerencia, heredaGlobal, fuente } = (herencia ?? {}) as Record<string, unknown>;
  return fuenteHerencia === 'tenantSuperAdmin' && !heredaGlobal && !fuente;
}
