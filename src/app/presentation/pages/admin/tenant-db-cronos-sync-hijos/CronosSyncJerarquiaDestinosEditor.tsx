import { AlertTriangle, ArrowRight, Plus, Trash2 } from 'lucide-react';

import type { DestinoReplica, TenantDbConfig } from '@/app/services/tenantDbService';
import {
  nombreBackupSugerido,
  opcionesDestino,
  vistaPreviaDestino,
  type ResultadoValidacionDestinos,
} from '@/app/presentation/pages/admin/hooks/destinosReplicaCron';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface CronosSyncJerarquiaDestinosEditorProps {
  configs: TenantDbConfig[];
  cargando: boolean;
  error: string | null;
  destinos: DestinoReplica[];
  validacion: ResultadoValidacionDestinos;
  confirmado: boolean;
  disabled: boolean;
  onChange: (destinos: DestinoReplica[]) => void;
  onConfirmadoChange: (confirmado: boolean) => void;
}

const SELECT_CLASE = 'h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-50';

/**
 * Editor de destinos de la copia hijo → padre: por cada fila se elige la BD productiva (origen, solo lectura),
 * la conexión destino y el nombre de la BD backup nueva. Sin lógica propia: valida y transforma el hook/util.
 */
export function CronosSyncJerarquiaDestinosEditor({
  configs, cargando, error, destinos, validacion, confirmado, disabled, onChange, onConfirmadoChange,
}: CronosSyncJerarquiaDestinosEditorProps) {
  const actualizar = (indice: number, cambios: Partial<DestinoReplica>) =>
    onChange(destinos.map((d, i) => (i === indice ? { ...d, ...cambios } : d)));

  const elegirOrigen = (indice: number, origenId: string) => {
    const origen = configs.find((c) => c.iud === origenId);
    const actual = destinos[indice];
    // Sugiere un nombre de backup solo si el usuario aún no escribió uno.
    const backupDbName = actual.backupDbName.trim() || !origen ? actual.backupDbName : nombreBackupSugerido(origen.dbName);
    actualizar(indice, { origenId, backupDbName });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">BD productiva → BD backup</CardTitle>
        <CardDescription>
          La BD productiva solo se lee. La copia se escribe únicamente en una BD <strong>nueva</strong> dentro del cluster de la
          conexión destino elegida; nunca en la base propia de esa conexión ni en una conexión productiva.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-xs text-destructive">{error}</p>}
        {cargando && <p className="text-xs text-muted-foreground">Cargando conexiones…</p>}
        {!cargando && destinos.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Sin destinos: el cron usa el modo anterior (cada hija hacia su padre con su BD backup). Agrega uno para activar la copia elegida.
          </p>
        )}

        {destinos.map((destino, i) => {
          const errores = validacion.errores[i] ?? {};
          const vista = vistaPreviaDestino(destino, configs);
          return (
            <div key={i} className="space-y-2 rounded-md border px-3 py-3">
              <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_1fr_auto] md:items-start">
                <div className="space-y-1">
                  <Label className="text-xs">BD productiva (origen, solo lectura)</Label>
                  <select
                    className={SELECT_CLASE}
                    value={destino.origenId}
                    disabled={disabled}
                    onChange={(e) => elegirOrigen(i, e.target.value)}
                  >
                    <option value="">Selecciona una conexión…</option>
                    {configs.map((c) => (
                      <option key={c.iud} value={c.iud}>{c.poolName} — {c.dbName}</option>
                    ))}
                  </select>
                  {errores.origen && <p className="text-xs text-destructive">{errores.origen}</p>}
                </div>
                <ArrowRight className="mt-7 hidden h-4 w-4 text-muted-foreground md:block" />
                <div className="space-y-1">
                  <Label className="text-xs">Conexión destino (cluster del backup)</Label>
                  <select
                    className={SELECT_CLASE}
                    value={destino.destinoId}
                    disabled={disabled}
                    onChange={(e) => actualizar(i, { destinoId: e.target.value })}
                  >
                    <option value="">Selecciona una conexión…</option>
                    {opcionesDestino(configs, destino.origenId).map((c) => (
                      <option key={c.iud} value={c.iud}>{c.poolName} — {c.dbName}</option>
                    ))}
                  </select>
                  {errores.destino && <p className="text-xs text-destructive">{errores.destino}</p>}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Nombre de la BD backup (nueva)</Label>
                  <Input
                    className="font-mono"
                    value={destino.backupDbName}
                    disabled={disabled}
                    placeholder="ej. Mabs-Productions-replica"
                    onChange={(e) => actualizar(i, { backupDbName: e.target.value })}
                  />
                  {errores.nombre && <p className="text-xs text-destructive">{errores.nombre}</p>}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="mt-5"
                  disabled={disabled}
                  aria-label="Quitar destino"
                  onClick={() => onChange(destinos.filter((_, j) => j !== i))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {vista && <p className="font-mono text-xs text-primary">{vista}</p>}
            </div>
          );
        })}

        {validacion.global && (
          <p className="flex items-center gap-1 text-xs text-destructive">
            <AlertTriangle className="h-4 w-4" />
            {validacion.global}
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || configs.length < 2}
          onClick={() => onChange([...destinos, { origenId: '', destinoId: '', backupDbName: '' }])}
        >
          <Plus className="mr-1 h-4 w-4" />
          Agregar BD productiva → BD backup
        </Button>

        <div className="flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2">
          <Checkbox
            id="confirmar-destinos-replica"
            checked={confirmado}
            disabled={disabled || destinos.length === 0}
            onCheckedChange={(valor) => onConfirmadoChange(valor === true)}
          />
          <Label htmlFor="confirmar-destinos-replica" className="text-xs font-normal leading-snug">
            Confirmo que revisé la vista previa: la BD productiva solo se lee y la copia se escribe únicamente en la BD backup indicada.
            Es necesario para activar el interruptor.
          </Label>
        </div>
      </CardContent>
    </Card>
  );
}
