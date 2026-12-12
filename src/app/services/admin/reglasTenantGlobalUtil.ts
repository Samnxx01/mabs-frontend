/**
 * Normalización y filtros puros del listado de tenant globales con alcance de reglas.
 */
/** Datos del actor que devuelve el listado. */
export type ActorContext = {
  scope?: string | null;
  tenantSuperAdminId?: string | null;
  tenantGlobalId?: string | null;
  tenantCorporativoId?: string | null;
  rol?: string | null;
};

export type TenantGlobalListRow = {
  id?: string;
  tenantGlobalId?: string;
  label?: string;
  tenantSuperAdmin?: string | null;
  tenantGlobalAdmin?: string | null;
  corporativo?: string | null;
  coporativo?: unknown;
};

/** Extrae las filas del listado en cualquiera de sus formas. */
export function pickRows(payload: unknown): TenantGlobalListRow[] {
  if (!payload || typeof payload !== 'object') return [];
  const p = payload as Record<string, unknown>;
  if (Array.isArray(p.data)) return p.data as TenantGlobalListRow[];
  const items = p.items ?? (p.data as Record<string, unknown> | undefined)?.items;
  if (Array.isArray(items)) return items as TenantGlobalListRow[];
  return [];
}

/** Extrae el actor de la respuesta, si viene. */
export function pickActor(payload: unknown): ActorContext | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  const a = p.actor;
  if (a && typeof a === 'object') return a as ActorContext;
  return null;
}

/** Id del tenant global de la fila. */
export function rowId(r: TenantGlobalListRow): string {
  return String(r.tenantGlobalId || r.id || '').trim();
}

/** Filas únicas por tenant global (se descartan las que no tienen id). */
export function filasUnicasTenantGlobal(rows: TenantGlobalListRow[]): TenantGlobalListRow[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const id = rowId(r);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/** Filtra por id, etiqueta, corporativo o tenant global padre. */
export function filtrarTenantGlobales(rows: TenantGlobalListRow[], query: string): TenantGlobalListRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((r) => {
    const id = rowId(r);
    const label = String(r.label || '').toLowerCase();
    const corp = String(r.corporativo || '').toLowerCase();
    const admin = String(r.tenantGlobalAdmin || '').toLowerCase();
    return id.includes(q) || label.includes(q) || corp.includes(q) || admin.includes(q);
  });
}

/** Indica si la sesión es de plataforma (SuperAdmin sin tenant global ni corporativo). */
export const esSesionListadoPlataforma = (actor: ActorContext | null): boolean =>
  Boolean(String(actor?.tenantSuperAdminId || '').trim()) && !actor?.tenantGlobalId && !actor?.tenantCorporativoId;
