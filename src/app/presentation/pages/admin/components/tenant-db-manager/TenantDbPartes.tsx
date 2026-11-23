import { type TenantDbConfig, type TenantDisponible, type ContenedorParametrizacion } from '../../../../../services/tenantDbService';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { buildCorporativoMapKey, getContenedorTreeLabel, resolveTenantDisponibleByCorporativoId } from '../../hooks/tenantDbManagerTipos';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function MigrationBadge({ status }: { status: TenantDbConfig['migrationStatus'] }) {
  const map: Record<TenantDbConfig['migrationStatus'], { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
    pendiente:   { label: 'Pendiente',   variant: 'secondary' },
    en_proceso:  { label: 'En proceso',  variant: 'outline' },
    completada:  { label: 'Completada',  variant: 'default' },
    fallida:     { label: 'Fallida',     variant: 'destructive' },
  };
  const { label, variant } = map[status] ?? map.pendiente;
  return <Badge variant={variant}>{label}</Badge>;
}

// ─── ContenedorSelect ────────────────────────────────────────────────────────


export function ContenedorSelect({
  corporativoId,
  contenedorId,
  tenantsDisponibles,
  contenedoresPorTenant,
  contenedoresVisibles = [],
  usarVistaGlobal = false,
  disabled = false,
  onSelect,
}: {
  corporativoId: string;
  contenedorId: string;
  tenantsDisponibles: TenantDisponible[];
  contenedoresPorTenant: Map<string, ContenedorParametrizacion[]>;
  contenedoresVisibles?: ContenedorParametrizacion[];
  usarVistaGlobal?: boolean;
  disabled?: boolean;
  onSelect: (c: ContenedorParametrizacion) => void;
}) {
  const tenantId = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, corporativoId)?.iud ?? '';
  const corporativoKey = buildCorporativoMapKey(corporativoId);
  const contenedores = usarVistaGlobal && contenedoresVisibles.length > 0
    ? contenedoresVisibles
    : (
      contenedoresPorTenant.get(tenantId)
      ?? (corporativoKey ? contenedoresPorTenant.get(corporativoKey) : undefined)
      ?? []
    );

  return (
    <div className="space-y-2">
      <Label htmlFor="contenedor-select">Contenedor (nombre descriptivo)</Label>
      <select
        id="contenedor-select"
        className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 w-full"
        value={contenedorId}
        disabled={disabled}
        onChange={e => {
          const c = contenedores.find(x => x.iud === e.target.value);
          if (c) onSelect(c);
        }}
      >
        <option value="">Selecciona un contenedor u opción manual...</option>
        {contenedores.map((c, idx) => (
          <option key={c.iud || `contenedor-${idx}`} value={c.iud}>
            {getContenedorTreeLabel(c)}
          </option>
        ))}
      </select>
      <p className="text-xs text-muted-foreground">
        Alias visual para identificar este tenant. Crea nuevos en el botón + arriba.
      </p>
    </div>
  );
}
