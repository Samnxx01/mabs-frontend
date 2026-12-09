import { useEffect, useState } from 'react';
import { ArrowRight, AlertTriangle } from 'lucide-react';

import { tenantDbService, type TenantDbConfig } from '@/app/services/tenantDbService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const idDe = (v: TenantDbConfig['parentTenantDbConfig']): string =>
  v && typeof v === 'object' ? String(v.iud ?? v._id ?? '') : String(v ?? '');

const alternarOrigen = (origenes: string[], id: string): string[] =>
  origenes.includes(id) ? origenes.filter((o) => o !== id) : [...origenes, id];

/**
 * Panel: por cada conexión hija muestra qué cluster/BD del padre
 * recibe la copia y en qué base de backup se escribirá. Las hijas sin
 * backupReplicaDbName se marcan como omitidas por el cron.
 */
export interface CronosSyncJerarquiaDestinosSectionProps {
  /** Ids de las hijas elegidas como origen; vacío = todas. */
  origenes: string[];
  disabled: boolean;
  onChange: (origenes: string[]) => void;
}

export function CronosSyncJerarquiaDestinosSection({ origenes, disabled, onChange }: CronosSyncJerarquiaDestinosSectionProps) {
  const [configs, setConfigs] = useState<TenantDbConfig[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    tenantDbService.listarActivos()
      .then((r) => setConfigs(r.data ?? []))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No se pudo cargar'));
  }, []);

  const porId = new Map((configs ?? []).map((c) => [c.iud, c]));
  const hijas = (configs ?? []).filter((c) => idDe(c.parentTenantDbConfig));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Destinos de la copia (qué cluster y qué BD se afecta)</CardTitle>
        <CardDescription>
          Marca desde qué bases quieres replicar (sin ninguna marcada se replican todas las que tengan BD backup). Para cambiar el nombre de la BD backup edita la conexión en la pestaña de conexiones.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {error && <p className="text-xs text-destructive">{error}</p>}
        {configs && hijas.length === 0 && (
          <p className="text-xs text-muted-foreground">No hay conexiones hijas con padre asignado.</p>
        )}
        {hijas.map((h) => {
          const padre = porId.get(idDe(h.parentTenantDbConfig));
          const padrePool = padre?.poolName
            ?? (typeof h.parentTenantDbConfig === 'object' ? h.parentTenantDbConfig?.poolName : undefined)
            ?? 'padre';
          const backup = h.backupReplicaDbName?.trim();
          const choca = Boolean(backup && padre?.dbName && backup === padre.dbName);
          return (
            <div key={h.iud} className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2 text-xs">
              <input
                type="checkbox"
                aria-label={`Replicar desde ${h.dbName}`}
                checked={origenes.includes(h.iud)}
                disabled={disabled}
                onChange={() => onChange(alternarOrigen(origenes, h.iud))}
              />
              <div>
                <div className="font-medium">{h.poolName}{h.productivo ? ' · PRODUCTIVA (solo lectura)' : ''}</div>
                <div className="font-mono text-muted-foreground">origen: {h.dbName}</div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <div>
                <div className="font-medium">Cluster del padre: {padrePool}</div>
                <div className="font-mono text-muted-foreground">BD operativa (NO se toca): {padre?.dbName ?? '—'}</div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              {backup && !choca ? (
                <div className="font-mono font-medium text-primary">BD backup: {backup}</div>
              ) : (
                <div className="flex items-center gap-1 font-medium text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  {choca ? 'La BD backup coincide con la operativa del padre' : 'Sin BD backup: el cron omite esta hija'}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
