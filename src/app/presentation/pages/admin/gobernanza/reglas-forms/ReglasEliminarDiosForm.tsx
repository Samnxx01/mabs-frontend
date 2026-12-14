import { useReglasEliminarDios, type AccionRegla } from '@/app/hooks/gobernanza/useReglasEliminarDios';
import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ENDPOINT_ID_BY_REGLAS_COMPONENT } from './gobernanzaReglasFormRegistry';
import { ParametrosGobernanzaWithRouting } from "../ParametrosGobernanzaWithRouting";
import type { GobernanzaReglasFormProps } from './types';
import { ReglaDetailPanel } from './ReglaDetailPanel';
import { ReglasDesactivadasDiosModal } from './ReglasDesactivadasDiosModal';

const ENDPOINT_ID = ENDPOINT_ID_BY_REGLAS_COMPONENT.ReglasEliminarDiosForm;

type Fase = 'idle' | 'loading' | 'error';

export function ReglasEliminarDiosForm(props: GobernanzaReglasFormProps): React.ReactElement {
  if (!props.embeddedApiForm) return (
    <ParametrosGobernanzaWithRouting mode="full" initialSection="reglas" lockedSection="reglas" allowedEndpointIds={[ENDPOINT_ID]} initialEndpointId={ENDPOINT_ID} singleFormInline />
  );
  return <ReglasEliminarDiosFormContent />;
}

function ConfirmPanel({
  rid,
  confirmar,
  faseAccion,
  errorAccion,
  onConfirmar,
  onCancelar,
}: {
  rid: string;
  confirmar: { id: string; accion: AccionRegla };
  faseAccion: Fase;
  errorAccion: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
}): React.ReactElement {
  const esEliminar = confirmar.accion === 'eliminar';
  return (
    <div className={`mt-2 rounded-md border p-3 space-y-2 ${
      esEliminar ? 'border-destructive/40 bg-destructive/5' : 'border-warning/40 bg-warning/10'
    }`}>
      <p className={`text-sm font-medium ${esEliminar ? 'text-destructive' : 'text-warning'}`}>
        {esEliminar
          ? '¿Confirmas eliminar permanentemente esta regla?'
          : '¿Confirmas desactivar esta regla?'}
      </p>
      <p className="font-mono text-xs text-muted-foreground break-all">{rid}</p>
      <div className="flex gap-2">
        <Button
          variant={esEliminar ? 'destructive' : 'outline'}
          size="sm"
          onClick={onConfirmar}
          disabled={faseAccion === 'loading'}
          className={!esEliminar ? 'border-warning/50 text-warning' : ''}
        >
          {faseAccion === 'loading'
            ? `${esEliminar ? 'Eliminando' : 'Desactivando'}…`
            : 'Confirmar'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onCancelar}
          disabled={faseAccion === 'loading'}
        >
          Cancelar
        </Button>
      </div>
      {errorAccion && <p className="text-xs text-destructive">{errorAccion}</p>}
    </div>
  );
}

function VistaSelectionConfirmPanel({
  rid,
  count,
  fase,
  error,
  onConfirmar,
  onCancelar,
}: {
  rid: string;
  count: number;
  fase: Fase;
  error: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
}): React.ReactElement {
  return (
    <div className="mt-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 space-y-2">
      <p className="text-sm font-medium text-destructive">
        Desactivar {count} vista{count !== 1 ? 's' : ''} seleccionada{count !== 1 ? 's' : ''}
      </p>
      <p className="text-xs text-muted-foreground">
        Las vistas seleccionadas quedarán desactivadas en la regla{' '}
        <span className="font-mono break-all">{rid}</span>.
        El resto de vistas no se verán afectadas.
      </p>
      <div className="flex gap-2">
        <Button
          variant="destructive"
          size="sm"
          onClick={onConfirmar}
          disabled={fase === 'loading' || count === 0}
        >
          {fase === 'loading' ? 'Desactivando…' : `Desactivar ${count} vista${count !== 1 ? 's' : ''}`}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onCancelar}
          disabled={fase === 'loading'}
        >
          Cancelar
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function ReglasEliminarDiosFormContent(): React.ReactElement {
  const {
    faseSa,
    errorSa,
    tenantSelId,
    faseReglas,
    reglas,
    errorReglas,
    confirmar,
    setConfirmar,
    faseAccion,
    errorAccion,
    setErrorAccion,
    resultados,
    modoVistaId,
    vistasSel,
    faseVistas,
    errorVistas,
    handleTenantChange,
    handleConfirmar,
    handleDesactivarVistas,
    toggleVistaId,
    selectAllVistas,
    clearAllVistas,
    enterModoVistas,
    salirModoVistas,
    tenantsManipulables,
    tenantsBloqueados,
  } = useReglasEliminarDios();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
        <Badge variant="outline" className="rounded-md">Eliminar regla DIOS</Badge>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Eliminación de regla de plataforma. Solo tenants SA raíz (sin codigoPadre) pueden ser
          manipulados por rol DIOS.
        </p>
      </div>

      {/* Acceso rápido a reglas desactivadas */}
      <div className="flex justify-end">
        <ReglasDesactivadasDiosModal />
      </div>

      {/* Selector tenant SA */}
      <div className="space-y-1">
        <label className="block text-sm font-medium">
          Tenant SuperAdmin <span className="text-destructive">*</span>
        </label>
        {faseSa === 'loading' ? (
          <p className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando tenants del scope JWT" /></p>
        ) : faseSa === 'error' ? (
          <p className="text-xs text-destructive">{errorSa}</p>
        ) : (
          <select
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            value={tenantSelId}
            onChange={handleTenantChange}
          >
            <option value="">— Selecciona un tenant SA —</option>
            {tenantsManipulables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.codigoJerarquia ? `[${t.codigoJerarquia}] ` : ''}{t.id}
              </option>
            ))}
            {tenantsBloqueados.length > 0 && (
              <optgroup label="Sin acceso DIOS (tienen codigoPadre)">
                {tenantsBloqueados.map((t) => (
                  <option key={t.id} value="" disabled>
                    {t.codigoJerarquia ? `[${t.codigoJerarquia}] ` : ''}{t.id} — bloqueado
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        )}
      </div>

      {/* Reglas del tenant */}
      {tenantSelId && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Reglas existentes</p>
          {faseReglas === 'loading' ? (
            <p className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando reglas" /></p>
          ) : faseReglas === 'error' ? (
            <p className="text-xs text-destructive">{errorReglas}</p>
          ) : reglas.length === 0 ? (
            <p className="text-xs text-muted-foreground">Este tenant no tiene reglas DIOS activas.</p>
          ) : (
            <div className="space-y-3">
              {reglas.map((regla) => {
                const rid = regla.iud || regla._id;
                const estaConfirmando = confirmar?.id === rid;
                const esDesactivada = regla.estado === false;
                const enModoVistas = modoVistaId === rid;

                const actionButtons = esDesactivada ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => { setConfirmar({ id: rid, accion: 'eliminar' }); setErrorAccion(null); salirModoVistas(); }}
                    disabled={faseAccion === 'loading'}
                  >
                    Eliminar permanente
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setConfirmar({ id: rid, accion: 'desactivar' }); setErrorAccion(null); salirModoVistas(); }}
                      disabled={faseAccion === 'loading' || faseVistas === 'loading'}
                      className="border-warning/50 text-warning hover:bg-warning/10"
                    >
                      Desactivar
                    </Button>
                    <Button
                      variant={enModoVistas ? 'secondary' : 'destructive'}
                      size="sm"
                      onClick={() => {
                        if (enModoVistas) salirModoVistas();
                        else enterModoVistas(rid);
                      }}
                      disabled={faseAccion === 'loading' || faseVistas === 'loading'}
                    >
                      {enModoVistas ? 'Cancelar' : 'Eliminar vistas'}
                    </Button>
                  </>
                );

                return (
                  <div key={rid}>
                    <ReglaDetailPanel
                      regla={regla}
                      actions={actionButtons}
                      vistaSelection={
                        enModoVistas
                          ? {
                              selectedIds: vistasSel,
                              onToggle: toggleVistaId,
                              onSelectAll: selectAllVistas,
                              onClearAll: clearAllVistas,
                            }
                          : undefined
                      }
                    />

                    {enModoVistas && (
                      <VistaSelectionConfirmPanel
                        rid={rid}
                        count={vistasSel.size}
                        fase={faseVistas}
                        error={errorVistas}
                        onConfirmar={handleDesactivarVistas}
                        onCancelar={salirModoVistas}
                      />
                    )}

                    {estaConfirmando && confirmar && !enModoVistas && (
                      <ConfirmPanel
                        rid={rid}
                        confirmar={confirmar}
                        faseAccion={faseAccion}
                        errorAccion={errorAccion}
                        onConfirmar={handleConfirmar}
                        onCancelar={() => { setConfirmar(null); setErrorAccion(null); }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Resultados exitosos */}
      {resultados.length > 0 && (
        <div className="rounded-md border border-success/30 bg-success/10 px-3 py-2 space-y-1">
          {resultados.map((r, i) => (
            <p key={i} className="text-sm text-success">
              Regla <span className="font-mono">{r.id.slice(0, 8)}…</span>{' '}
              {r.accion}.
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
