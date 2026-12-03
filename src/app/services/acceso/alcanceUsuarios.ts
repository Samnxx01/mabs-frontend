/**
 * Ramas por alcance (`scope`) de las pantallas de usuarios y tenants, sacadas de los componentes
 * (§ Componentes sin lógica). Cada variante conserva su comparación exacta; el permiso real lo valida el servidor.
 */
import { esRolDiosExacto } from '@/app/utils/esDios';

export const esAlcanceSuperAdmin = (scope: unknown): scope is 'SUPER_ADMIN' => scope === 'SUPER_ADMIN';

export const esAlcanceTenantGlobal = (scope: unknown): scope is 'TENANT_GLOBAL' => scope === 'TENANT_GLOBAL';

export const esAlcanceCorporativo = (scope: unknown): scope is 'CORPORATIVO' => scope === 'CORPORATIVO';

export const esAlcanceSuperAdminOTenantGlobal = (scope: unknown): scope is 'SUPER_ADMIN' | 'TENANT_GLOBAL' =>
  scope === 'SUPER_ADMIN' || scope === 'TENANT_GLOBAL';

/** Cualquiera de los tres alcances de la jerarquía. */
export const esAlcanceDeJerarquia = (scope: unknown): scope is 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO' =>
  scope === 'SUPER_ADMIN' || scope === 'TENANT_GLOBAL' || scope === 'CORPORATIVO';

/** En el alcance tenant global no se lista el rol DIOS (nombre exacto). */
export const rolVisibleEnAlcance = (scope: unknown, nombreRol: unknown): boolean =>
  scope !== 'TENANT_GLOBAL' || !esRolDiosExacto(nombreRol);
