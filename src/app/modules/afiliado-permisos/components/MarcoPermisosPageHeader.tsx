import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, Save, Users, Wifi, WifiOff } from 'lucide-react';
import { MARCO_AFILIADO_CODIGO } from '../constants/catalog-filters';
import { MarcoPermisosAyudaModal } from './MarcoPermisosAyudaModal';
import { MarcoRolSelector } from './MarcoRolSelector';
import { MarcoPermisosPorRolModal } from './MarcoPermisosPorRolModal';
import { ModosAutorizacionModal } from './ModosAutorizacionModal';
import { ReglasMenuRolModal } from './ReglasMenuRolModal';
import type { AccionOption, Route } from '@/app/services/routesService';
import type { MarcoPermisosAfiliado, RolMarcoParametrizable } from '../types/marco.types';

type Props = {
  rutasCatalogo: Route[];
  accionesCatalogo: AccionOption[];
  saving: boolean;
  syncing: boolean;
  marcoLoading?: boolean;
  hasMarco: boolean;
  marcoActivo: MarcoPermisosAfiliado | null;
  roles: RolMarcoParametrizable[];
  rolSeleccionadoId: string | null;
  rolSeleccionado: RolMarcoParametrizable | null;
  onRolChange: (rolId: string) => void;
  vistasCount: number;
  accionesCount: number;
  realtimeConnected: boolean;
  onRecargar: () => void;
  onSincronizar: () => void;
  onGuardar: () => void;
};

export function MarcoPermisosPageHeader({
  rutasCatalogo,
  accionesCatalogo,
  saving,
  syncing,
  marcoLoading = false,
  hasMarco,
  marcoActivo,
  roles,
  rolSeleccionadoId,
  rolSeleccionado,
  onRolChange,
  vistasCount,
  accionesCount,
  realtimeConnected,
  onRecargar,
  onSincronizar,
  onGuardar,
}: Props): React.ReactElement {
  const codigoMarco = rolSeleccionado?.codigo ?? marcoActivo?.codigo ?? MARCO_AFILIADO_CODIGO;
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="space-y-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Techo permisos afiliado</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Parametrización del marco{' '}
            <code className="rounded bg-muted px-1">{codigoMarco}</code>. Los usuarios con el rol
            seleccionado solo pueden usar rutas y métodos HTTP incluidos aquí.
          </p>
        </div>
        <MarcoRolSelector
          roles={roles}
          rolSeleccionadoId={rolSeleccionadoId}
          onRolChange={onRolChange}
          disabled={saving || syncing || marcoLoading}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <div
          className={`inline-flex h-9 items-center rounded-md border px-3 text-xs font-medium ${
            realtimeConnected
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'border-amber-300 bg-amber-50 text-amber-700'
          }`}
          title={realtimeConnected ? 'Socket conectado y escuchando cambios' : 'El socket intentara reconectarse automaticamente'}
        >
          {realtimeConnected ? <Wifi className="mr-2 h-4 w-4" /> : <WifiOff className="mr-2 h-4 w-4" />}
          Tiempo real · {realtimeConnected ? 'Conectado' : 'Reconectando'}
        </div>
        <MarcoPermisosAyudaModal
          marcoActivo={marcoActivo}
          vistasCount={vistasCount}
          accionesCount={accionesCount}
        />
        <MarcoPermisosPorRolModal roles={roles} rutas={rutasCatalogo} acciones={accionesCatalogo} />
        <ModosAutorizacionModal onCambio={onRecargar} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRecargar}
          disabled={saving || syncing}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Recargar
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onSincronizar}
          disabled={syncing || saving || marcoLoading || !hasMarco}
        >
          {syncing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Users className="mr-2 h-4 w-4" />
          )}
          Sincronizar mi sesión
        </Button>
        <Button type="button" size="sm" onClick={onGuardar} disabled={saving || syncing || marcoLoading}>
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Guardar techo
        </Button>
        <ReglasMenuRolModal rolId={rolSeleccionadoId} disabled={saving || syncing} />
      </div>
    </div>
  );
}
