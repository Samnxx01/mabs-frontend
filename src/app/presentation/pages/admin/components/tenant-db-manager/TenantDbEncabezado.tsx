import { Database, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'cargarConfigs' | 'abrirDlgNuevaConexion' | 'loading' | 'esSuperAdmin'>;

/** Sección de Conexiones de BD por Tenant (TenantDbEncabezado); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbEncabezado({ cargarConfigs, abrirDlgNuevaConexion, loading, esSuperAdmin }: Props) {
  return (
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Database className="w-7 h-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Conexiones de BD por Tenant</h1>
            <p className="text-sm text-muted-foreground">
              Gestiona las cadenas de conexión MongoDB y la sincronización de colecciones desde master
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={cargarConfigs} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button
            size="sm"
            onClick={abrirDlgNuevaConexion}
            disabled={!esSuperAdmin}
            title={!esSuperAdmin ? 'Solo tenantSuperAdmin puede registrar conexiones' : undefined}
          >
            <Plus className="w-4 h-4 mr-2" />
            Nueva conexión
          </Button>
        </div>
      </div>
  );
}
