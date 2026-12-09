import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
findReglaPlataformaPorSuperAdmin
} from "../parametrosGobernanzaPureHelpers";
import {
idsDePoliticas,
politicaMarcada
} from '@/app/services/gobernanza/formulario/camposTenant';
import {
esActorDiosRaizPorAlgunaFila,
politicasSegunReglaTecho,
} from '@/app/services/gobernanza/reglasRolDios';


/** Renderiza campos de esta responsabilidad con el estado existente; no inicia cargas adicionales. */
export function GobernanzaCampoPoliticas({ contexto, endpoint, field }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'field'>) {
  const { jerarquiaSaCounters, politicasRuntimeCatalog, ruleCatalog, tenantGlobalActor, setReglasPoliticasRuntimeSel, getFieldValue, getReglasPoliticasRuntimeSel, consultaReglasGlobalesRamaCorporativo, diosReglaAlcanceFormularioEditable, politicaRuntimeId, politicaRuntimeLabel, toggleReglaPoliticaRuntime } = contexto;

          const seleccionadas = getReglasPoliticasRuntimeSel(endpoint.id);
          // En "Actualizar reglas", quien no es DIOS raíz ve solo las políticas parametrizadas en la regla del tenant
          // (no el catálogo completo). El DIOS raíz sigue viendo todas para poder asignarlas.
          const actorSaIdPoliticas = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
          const actorEsDiosRaizPoliticas =
            esActorDiosRaizPorAlgunaFila(tenantGlobalActor?.rol, jerarquiaSaCounters, actorSaIdPoliticas);
          const reglaPoliticasId = endpoint.id === 'tenant-actualizar-global-reglas'
            ? getFieldValue(endpoint.id, 'x-regla-id').trim()
            : '';
          // En "Crear regla SA" el techo de políticas es la regla propia del actor (la del padre).
          const reglaPoliticas = reglaPoliticasId
            ? ruleCatalog[reglaPoliticasId]
            : (endpoint.id === 'tenant-crear-dios-reglas' && actorSaIdPoliticas
              ? findReglaPlataformaPorSuperAdmin(ruleCatalog, actorSaIdPoliticas)
              : null);
          const { idsPoliticasRegla, politicasListadas } = politicasSegunReglaTecho(
            reglaPoliticas, actorEsDiosRaizPoliticas, politicasRuntimeCatalog, politicaRuntimeId,
          );
          const esReglasConCatalogoCompleto =
            endpoint.id === 'tenant-crear-global-reglas' ||
            endpoint.id === 'tenant-actualizar-global-reglas' ||
            endpoint.id === 'tenant-crear-dios-reglas' ||
            endpoint.id === 'tenant-actualizar-dios-reglas';
          const politicasDeshabilitadas =
            (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
            !diosReglaAlcanceFormularioEditable(endpoint)
            || consultaReglasGlobalesRamaCorporativo(endpoint.id);
          return (
            <div key={field.name} className="space-y-2">
              {esReglasConCatalogoCompleto ? (
                <p className="text-[11px] text-muted-foreground">
                  {idsPoliticasRegla
                    ? 'Políticas runtime parametrizadas en la regla de este tenant. '
                    : 'Listado de políticas runtime disponibles. '}
                  Al guardar se envían exactamente las que marques en{' '}
                  <span className="font-mono">politicasRuntimeIds</span>
                  {idsPoliticasRegla ? '.' : ', sin importar el SA seleccionado.'}
                </p>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <Label>{field.label}</Label>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    disabled={politicasDeshabilitadas || !politicasListadas.length}
                    onClick={() => {
                      setReglasPoliticasRuntimeSel((prev) => ({
                        ...prev,
                        [endpoint.id]: idsDePoliticas(politicasListadas, politicaRuntimeId),
                      }));
                    }}
                  >
                    Todas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2 text-xs"
                    disabled={politicasDeshabilitadas || !seleccionadas.length}
                    onClick={() => setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpoint.id]: [] }))}
                  >
                    Ninguna
                  </Button>
                </div>
              </div>
              <div className="space-y-1 rounded-md border border-border p-2">
                {!politicasListadas.length ? (
                  <p className="text-xs text-muted-foreground">
                    {idsPoliticasRegla
                      ? 'Esta regla no tiene políticas runtime parametrizadas.'
                      : 'Sin políticas runtime (recarga datos o crea políticas primero).'}
                  </p>
                ) : (
                  politicasListadas.map((politica) => {
                    const id = politicaRuntimeId(politica);
                    if (!id) return null;
                    const efecto = String(politica.efecto || '').trim();
                    const tipo = String(politica.tipo || '').trim();
                    return (
                      <label
                        key={id}
                        className={`flex items-start gap-2 rounded px-1 py-0.5 text-xs ${politicasDeshabilitadas ? 'opacity-70' : 'cursor-pointer hover:bg-muted/60'}`}
                      >
                        <input
                          type="checkbox"
                          className="accent-success mt-0.5 shrink-0"
                          checked={politicaMarcada(seleccionadas, id)}
                          disabled={politicasDeshabilitadas}
                          onChange={(e) => toggleReglaPoliticaRuntime(endpoint.id, id, e.target.checked)}
                        />
                        <span className="min-w-0 leading-snug">
                          <span className="font-medium">{politicaRuntimeLabel(politica)}</span>
                          {(tipo || efecto) ? (
                            <span className="ml-1 text-[10px] text-muted-foreground">
                              {[tipo, efecto].filter(Boolean).join(' · ')}
                            </span>
                          ) : null}
                          <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{id}</span>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {seleccionadas.length
                  ? `${seleccionadas.length} política(s) se enviarán en politicasRuntimeIds al guardar la regla.`
                  : esReglasConCatalogoCompleto
                    ? 'Sin políticas marcadas: al guardar se enviará politicasRuntimeIds como arreglo vacío.'
                    : 'Opcional: vincula una o varias políticas runtime a la regla.'}
              </p>
            </div>
          );
        
}
