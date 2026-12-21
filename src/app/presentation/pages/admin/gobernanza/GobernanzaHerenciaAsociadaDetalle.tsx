import React from 'react';
import { Badge } from '@/components/ui/badge';
import { datosDePerfil, mensajeQuitarVistas } from '@/app/services/gobernanza/herenciaAsociadaDetalleVista';
import type { VistaItem } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { DiosReglaRecursosJerarquiaPanel } from './DiosReglaRecursosJerarquiaPanel';
import { useHerenciaAsociadaDetalle } from './hooks/useHerenciaAsociadaDetalle';

/** Datos de un perfil asociado a la herencia, o el aviso de que no los hay. */
function BloquePerfil({ perfil, titulo }: { perfil: unknown; titulo: string }) {
  const datos = datosDePerfil(perfil);
  return datos ? (
    <div className="rounded border border-border bg-background/90 px-2 py-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-info">{titulo}</p>
      <p className="font-medium text-foreground">{datos.nombre}</p>
      <p className="text-[11px] text-muted-foreground">{datos.detalle}</p>
    </div>
  ) : (
    <p className="text-[11px] italic text-muted-foreground">Sin datos de {titulo}</p>
  );
}

export const GobernanzaHerenciaAsociadaDetalle: React.FC<{ endpointId: string }> = ({ endpointId }) => {
  const detalle = useHerenciaAsociadaDetalle(endpointId);
  if (!detalle) return null;
  const {
    vistasDetalle, accionesDetalle, suiteGroups, sinSuite, suiteSummary, tgLabel, tcId, tcLabel, fuenteHerencia,
    etiquetaRol, rolHerencia, uDoc, usuarioHerencia, perfilGlobal, perfilSuperAdmin, asignadoPor, creadoPor, esSoloResumen,
    puedeSeleccionarVista, esEliminacion, seleccionadas, seleccionSet, arbolRecursos, fijarSeleccion, alternarVista,
    seleccionarTodas, limpiarSeleccion,
  } = detalle;

  const pintarVista = (vista: VistaItem) => (
    <label
      key={vista.id}
      className={`flex items-start gap-2 rounded border px-2 py-1.5 text-xs ${puedeSeleccionarVista ? 'cursor-pointer' : ''} ${puedeSeleccionarVista && seleccionSet.has(vista.id) ? 'border-destructive/30 bg-destructive/10' : 'border-border/80 bg-muted/50'}`}
    >
      {puedeSeleccionarVista && (
        <input
          type="checkbox"
          className="mt-0.5 shrink-0 accent-destructive"
          checked={seleccionSet.has(vista.id)}
          onChange={() => alternarVista(vista.id)}
        />
      )}
      <div>
        <p className="font-medium text-foreground">{vista.label}</p>
        {vista.path && <p className="text-muted-foreground/90">{vista.path}</p>}
      </div>
    </label>
  );

  return (
    <div className="md:col-span-2 rounded-lg border border-destructive/10 bg-destructive/50 p-3">
      <div className="mb-3 flex flex-wrap gap-2">
        <Badge variant="outline">Vistas: {vistasDetalle.length}</Badge>
        <Badge variant="outline">Acciones: {accionesDetalle.length}</Badge>
        <Badge variant="outline">Suites: {suiteGroups.size}</Badge>
      </div>
      <div className="mb-3 grid gap-2 rounded-md border border-border bg-card p-3 text-xs text-muted-foreground md:grid-cols-2">
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">TG: {tgLabel}</Badge>
          {tcId ? <Badge variant="secondary">TC: {tcLabel}</Badge> : null}
          <Badge variant="secondary">Fuente: {fuenteHerencia}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{etiquetaRol}: {rolHerencia}</Badge>
          <Badge variant="outline">Usuario: {usuarioHerencia}</Badge>
        </div>
        <div className="md:col-span-2">
          <span className="font-medium text-foreground">Jerarquia:</span> {suiteSummary}
        </div>
      </div>
      {esSoloResumen ? null : (<>
      <div className="mb-3 grid gap-3 rounded-md border border-info/20 bg-info/50 p-3 text-xs md:grid-cols-2">
        <div>
          <p className="mb-1 font-semibold text-foreground">Usuario asociado a la herencia (RegisUsu)</p>
          {uDoc?._id ? (
            <p className="mb-1 font-mono text-[10px] text-muted-foreground">{String(uDoc._id)}</p>
          ) : null}
          <p className="mb-2 text-foreground">{usuarioHerencia}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <BloquePerfil perfil={perfilGlobal} titulo="perfilGlobal (PerfilUsuGlobal)" />
            <BloquePerfil perfil={perfilSuperAdmin} titulo="perfilSuperAdmin (PerfilUsuSuperAdmin)" />
          </div>
        </div>
        <div>
          {asignadoPor ? (
            <>
              <p className="mb-1 font-semibold text-foreground">Asignado por (herencia global)</p>
              {asignadoPor._id ? (
                <p className="mb-1 font-mono text-[10px] text-muted-foreground">{String(asignadoPor._id)}</p>
              ) : null}
              <p className="mb-2 text-foreground">
                {String(asignadoPor.correo || asignadoPor._id || '-')}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <BloquePerfil perfil={asignadoPor.perfilGlobal} titulo="perfilGlobal" />
                <BloquePerfil perfil={asignadoPor.perfilSuperAdmin} titulo="perfilSuperAdmin" />
              </div>
            </>
          ) : creadoPor ? (
            <>
              <p className="mb-1 font-semibold text-foreground">Creado por (herencia corporativa)</p>
              {creadoPor._id ? (
                <p className="mb-1 font-mono text-[10px] text-muted-foreground">{String(creadoPor._id)}</p>
              ) : null}
              <p className="mb-2 text-foreground">
                {String(creadoPor.correo || creadoPor._id || '-')}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <BloquePerfil perfil={creadoPor.perfilGlobal} titulo="perfilGlobal" />
                <BloquePerfil perfil={creadoPor.perfilSuperAdmin} titulo="perfilSuperAdmin" />
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">Sin asignadoPor / creadoPor en este registro.</p>
          )}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-md border border-border bg-card p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Vistas parametrizadas</p>
          {vistasDetalle.length === 0 ? (
            <p className="text-xs text-muted-foreground">Sin vistas parametrizadas.</p>
          ) : puedeSeleccionarVista && arbolRecursos ? (
            <div className="max-h-72 overflow-y-auto">
              <DiosReglaRecursosJerarquiaPanel
                tree={arbolRecursos.tree}
                flatFallback={arbolRecursos.flatFallback}
                seleccionados={seleccionadas}
                onChangeSeleccion={fijarSeleccion}
                loading={arbolRecursos.loading}
              />
            </div>
          ) : (
            <div className="max-h-64 overflow-auto space-y-3 pr-1">
              {/* Vistas agrupadas por suite */}
              {Array.from(suiteGroups.entries()).map(([suiteId, sg]) => (
                <div key={suiteId}>
                  <p className="mb-1 rounded bg-muted px-2 py-0.5 text-xs font-bold text-foreground">{sg.suiteName}</p>
                  {Array.from(sg.modulos.entries()).map(([mKey, mg]) => (
                    <div key={mKey} className="ml-2 mb-1">
                      {mg.moduloName && mKey !== '__direct__' && (
                        <p className="mb-0.5 text-xs font-semibold text-muted-foreground pl-1">{mg.moduloName}</p>
                      )}
                      <div className="ml-2 space-y-1">
                        {mg.vistas.map(pintarVista)}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
              {/* Vistas sin suite */}
              {sinSuite.length > 0 && (
                <div>
                  <p className="mb-1 rounded bg-warning/10 px-2 py-0.5 text-xs font-bold text-warning">Sin suite asignada</p>
                  <div className="ml-2 space-y-1">
                    {sinSuite.map(pintarVista)}
                  </div>
                </div>
              )}
            </div>
          )}
          {puedeSeleccionarVista && vistasDetalle.length > 0 && (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="text-xs text-destructive underline"
                  onClick={seleccionarTodas}
                >
                  Seleccionar todas
                </button>
                <button type="button" className="text-xs text-muted-foreground underline" onClick={limpiarSeleccion}>
                  Limpiar selección
                </button>
              </div>
              {seleccionadas.length > 0 ? (
                <div className="rounded border border-warning/20 bg-warning/10 px-2 py-1.5">
                  <p className="text-xs font-medium text-warning">{mensajeQuitarVistas(esEliminacion, seleccionadas.length)}</p>
                </div>
              ) : (
                <p className="text-xs font-medium text-destructive">{mensajeQuitarVistas(esEliminacion, 0)}</p>
              )}
              <p className="text-xs text-muted-foreground/90">
                {esEliminacion
                  ? 'Marca vistas para quitarlas con PATCH; déjalo vacío solo si quieres borrar todo el registro con force.'
                  : 'Marca las vistas a quitar de la herencia; el payload usa vistaIds en una sola petición.'}
              </p>
            </div>
          )}
        </div>
        {/* ── Panel Acciones ── */}
        <div className="rounded-md border border-border bg-card p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Acciones parametrizadas</p>
          {accionesDetalle.length ? (
            <div className="max-h-64 space-y-1 overflow-auto pr-1">
              {accionesDetalle.map((accion: { id: string; label: string; method: string }) => (
                <div key={accion.id} className="rounded border border-border/80 bg-muted/50 px-2 py-1.5">
                  <p className="text-sm font-medium text-foreground">{accion.label}</p>
                  {accion.method && <p className="text-xs text-muted-foreground">{accion.method}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Sin acciones parametrizadas.</p>
          )}
        </div>
      </div>
      </>)}
    </div>
  );
};
