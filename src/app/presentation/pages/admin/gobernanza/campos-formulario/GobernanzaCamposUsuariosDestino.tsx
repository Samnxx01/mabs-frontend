import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import Precarga from '@/app/presentation/components/common/Precarga';
import { herenciasDeUsuario, resumenHerenciaExistente, tenantsDeHerencias } from '@/app/services/gobernanza/formulario/camposTenant';
import { alcanceUsuariosDestino } from '@/app/services/gobernanza/formulario/vistaPermisos';

/** Panel para marcar los usuarios que recibirán la herencia y ver las que ya tienen. */
export function GobernanzaCamposUsuariosDestino({ contexto, endpoint, manejadores }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'manejadores'>) {
  const { herenciasExistentesPorTG, herenciasPorUsuario, loadingHerenciasPorUsuario, loadingUsuarios, tenantGlobalActor, usuariosDestinoSel, usuariosDisponibles, getFieldValue, sincronizarContextoTenantGlobalPermUsuario, actorEsTenantGlobalScope } = contexto;
  if (endpoint.id !== 'perm-usuario-tenant-global') return null;
  const endpointId = endpoint.id;
  const isTG = actorEsTenantGlobalScope();
  const { tgId, scopeId } = alcanceUsuariosDestino({
    esTenantGlobal: isTG,
    tenantGlobalActorId: tenantGlobalActor?.tenantGlobalId,
    tenantGlobalElegido: isTG ? '' : getFieldValue(endpointId, 'tenantGlobalScope').trim(),
    corporativoElegido: isTG ? getFieldValue(endpointId, 'tenantCorporativoScope').trim() : '',
  });
  const disponibles = usuariosDisponibles[endpointId] || [];
  const seleccionados = usuariosDestinoSel[endpointId] || [];
  const cargando = !!loadingUsuarios[endpointId];
  const herenciasDelTG = herenciasExistentesPorTG[tgId] || [];

  if (!scopeId) return null;
  return (
    <div className="rounded-xl border border-info/10 bg-info/60 p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-info-foreground">
          Usuarios destino ({seleccionados.length}/{disponibles.length})
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded border border-info/30 bg-card px-2 py-1 text-xs text-info-foreground hover:bg-info/10"
            onClick={() => manejadores.alSeleccionarTodosDestino(endpointId, disponibles)}
            disabled={cargando}
          >Seleccionar todos</button>
          <button
            type="button"
            className="rounded border border-input bg-card px-2 py-1 text-xs text-muted-foreground hover:bg-muted/50"
            onClick={() => manejadores.alLimpiarDestino(endpointId)}
            disabled={cargando}
          >Limpiar</button>
          <button
            type="button"
            className="rounded border border-border bg-card px-2 py-1 text-xs text-muted-foreground hover:bg-muted/50"
            onClick={() => {
              void sincronizarContextoTenantGlobalPermUsuario(endpointId, tgId);
            }}
            disabled={cargando}
          >{cargando ? '...' : 'Recargar'}</button>
        </div>
      </div>
      {cargando ? (
        <p className="text-xs text-info-foreground"><Precarga variante="linea" mensaje="Cargando usuarios" /></p>
      ) : disponibles.length === 0 ? (
        <p className="text-xs text-muted-foreground">No hay usuarios disponibles.</p>
      ) : (
        <div className="max-h-48 overflow-auto rounded-md border border-info/20 bg-card p-2 space-y-2">
          {disponibles.map((u) => {
            const herenciasUsu = herenciasDeUsuario(herenciasDelTG, u.id);
            const tieneHerencia = herenciasUsu.length > 0;
            return (
              <div key={u.id} className="space-y-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={seleccionados.includes(u.id)}
                    onChange={(e) => manejadores.alMarcarUsuarioDestino(e, u, endpointId)}
                  />
                  <span className="flex-1 text-foreground">{u.label}</span>
                  {tieneHerencia && (
                    <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning-foreground">
                      {herenciasUsu.length} herencia{herenciasUsu.length > 1 ? 's' : ''}
                    </span>
                  )}
                </label>
                {seleccionados.includes(u.id) && (() => {
                  const hxUsu = herenciasPorUsuario[u.id] || [];
                  const loadingUsu = loadingHerenciasPorUsuario[u.id];
                  const tgsUsu = tenantsDeHerencias(hxUsu);
                  if (loadingUsu) return <p className="ml-5 text-[10px] text-muted-foreground/90"><Precarga variante="linea" mensaje="Validando tenants" /></p>;
                  if (!tgsUsu.length) return null;
                  return (
                    <div className="ml-5 rounded-md border border-success/20 bg-success/10 px-2 py-1.5 space-y-1">
                      <p className="text-[10px] font-semibold text-success-foreground uppercase tracking-wide">
                        Parametrizado en {tgsUsu.length} tenantGlobal{tgsUsu.length > 1 ? 'es' : ''}
                      </p>
                      {tgsUsu.map((tg) => (
                        <div key={tg.id} className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-success-foreground">
                          <span className="font-mono text-success-foreground">{tg.id.slice(-8)}</span>
                          <span className="flex-1 truncate">{tg.label !== tg.id ? tg.label : ''}</span>
                          <span>V:<strong>{tg.vistas}</strong></span>
                          <span>A:<strong>{tg.acciones}</strong></span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
                {tieneHerencia && seleccionados.includes(u.id) && (
                  <div className="ml-5 rounded-md border border-warning/20 bg-warning/10 px-2 py-1.5 space-y-1">
                    <p className="text-[10px] font-semibold text-warning-foreground uppercase tracking-wide">Herencias existentes</p>
                    {herenciasUsu.map((h: any) => {
                      const { hId, vistas, acciones, tgRef, tcRef } = resumenHerenciaExistente(h);
                      return (
                        <div key={hId} className="text-[10px] text-warning-foreground flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>Vistas: <strong>{vistas}</strong></span>
                          <span>Acciones: <strong>{acciones}</strong></span>
                          {tgRef && <span>TG: <strong>{tgRef}</strong></span>}
                          {tcRef && <span>TC: <strong>{tcRef}</strong></span>}
                          <span className="text-warning-foreground font-mono">{hId.slice(-6)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {seleccionados.length > 1 && (
        <p className="text-xs text-info-foreground font-medium">
          Se crearan {seleccionados.length} documentos de herencia (uno por usuario).
        </p>
      )}
    </div>
  );

}
