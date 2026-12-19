import { useLecturaVigente } from '@/app/hooks/gobernanza/useLecturaVigente';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTipoListarGlobalesContextoRoles } from '@/app/services/admin/reglasTenantGlobalService';

type ActorContext = {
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

function pickRows(payload: unknown): TenantGlobalListRow[] {
  if (!payload || typeof payload !== 'object') return [];
  const p = payload as Record<string, unknown>;
  if (Array.isArray(p.data)) return p.data as TenantGlobalListRow[];
  const items = p.items ?? (p.data as Record<string, unknown> | undefined)?.items;
  if (Array.isArray(items)) return items as TenantGlobalListRow[];
  return [];
}

function pickActor(payload: unknown): ActorContext | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  const a = p.actor;
  if (a && typeof a === 'object') return a as ActorContext;
  return null;
}

export function rowId(r: TenantGlobalListRow): string {
  return String(r.tenantGlobalId || r.id || '').trim();
}

export function useListadoTenantGlobales() {
  const lectura = useLecturaVigente();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<TenantGlobalListRow[]>([]);
  const [actor, setActor] = useState<ActorContext | null>(null);
  const [query, setQuery] = useState('');

  const loadTenantGlobales = useCallback(async () => {
    const vigente = lectura.iniciar();
    setLoading(true);
    setError('');
    try {
      const res = await getTipoListarGlobalesContextoRoles();
      if (!vigente()) return;
      const list = pickRows(res);
      const seen = new Set<string>();
      const deduped = list.filter((r) => {
        const id = rowId(r);
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
      setRows(deduped);
      setActor(pickActor(res));
    } catch (e: unknown) {
      if (!vigente()) return;
      const msg = e instanceof Error ? e.message : 'No se pudieron cargar los tenant globales';
      setError(msg);
      setRows([]);
      setActor(null);
    } finally {
      if (vigente()) setLoading(false);
    }
  }, [lectura]);

  useEffect(() => {
    void loadTenantGlobales();
  }, [loadTenantGlobales]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const id = rowId(r);
      const label = String(r.label || '').toLowerCase();
      const corp = String(r.corporativo || '').toLowerCase();
      const admin = String(r.tenantGlobalAdmin || '').toLowerCase();
      return id.includes(q) || label.includes(q) || corp.includes(q) || admin.includes(q);
    });
  }, [rows, query]);

  useGobernanzaRealtime(({ scopes }) => {
    if (scopes.includes('jerarquiaUsuarios') || scopes.includes('usuariosTenant')) return loadTenantGlobales();
  });
  return { loading, error, filtered, actor, query, setQuery, loadTenantGlobales };
}
