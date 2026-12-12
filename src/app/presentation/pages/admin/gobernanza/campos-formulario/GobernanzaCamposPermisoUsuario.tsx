import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Label } from '@/components/ui/label';
import { getEntityId, type HeredaGlobalOption } from '../parametrosGobernanzaPureHelpers';
import { unirOpcionesHerencia } from '@/app/services/gobernanza/formulario/camposTenant';

/** Selectores por alcance al asignar permisos a usuarios: el SA elige tenant global y el TG, herencia y corporativo. */
export function GobernanzaCamposPermisoUsuario({ contexto, endpoint, manejadores }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'manejadores'>) {
  const { tenantCorpErrorByEndpoint, tenantCorpLoadingByEndpoint, tenantGlobalActor, tenantGlobales, usuariosDestinoSel, setFieldValue, getFieldValue, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciaGlobalOpcionesParaTG, getHerenciasUsuariosSeleccionadosParaPermUsuario, getCorporativosDelTG, fetchTenantCorporativosByGlobal, actorEsTenantGlobalScope, actorEsTenantSuperAdmin } = contexto;
  if (endpoint.id !== 'perm-usuario-tenant-global') return null;
  const esSA = actorEsTenantSuperAdmin();
  const esTG = actorEsTenantGlobalScope();

  if (esSA) {
    const tgOptionsAll: HeredaGlobalOption[] = tenantGlobales.map((t) => ({ id: t.id, label: t.label }));
    const tsaSelected = getFieldValue(endpoint.id, 'tenantGlobalScope').trim() || String(tgOptionsAll[0]?.id || '');
    const herenciasPorUsuario = getHerenciasUsuariosSeleccionadosParaPermUsuario(tsaSelected);
    const herenciasYReglasTenant = getHeredaOptionsPermitidasPorTenantGlobal(tsaSelected);
    const herenciaParamOptions = unirOpcionesHerencia(herenciasYReglasTenant, herenciasPorUsuario);
    const herenciaSel = getFieldValue(endpoint.id, 'heredaGlobal').trim();
    const suitesConJerarquia = herenciaParamOptions.map((h) => ({ _id: h.id, name: h.label }));
    const usuariosDestinoOk = (usuariosDestinoSel[endpoint.id] || []).length > 0;
    return (
      <div className="space-y-2">
        <div>
          <Label>TenantGlobal *</Label>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
            value={tsaSelected}
            onChange={(e) => manejadores.alCambiarTgPermisoListado(e)}
          >
            <option value="">Selecciona tenantGlobal</option>
            {tgOptionsAll.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
          </select>
        </div>
        <div>
          <Label className="mt-2 block">Herencia parametrizada</Label>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
            value={herenciaSel}
            disabled={!tsaSelected || !usuariosDestinoOk || herenciaParamOptions.length === 0}
            onChange={(e) => manejadores.alElegirHerenciaParametrizada(e, tsaSelected)}
          >
            <option value="">
              {!tsaSelected
                ? 'Selecciona tenantGlobal primero'
                : !usuariosDestinoOk
                ? 'Selecciona al menos un usuario destino'
                : herenciaParamOptions.length
                ? 'Selecciona herencia global o regla (techo de vistas)'
                : 'Sin herencias ni reglas para este tenant — recarga datos o sincroniza reglas'}
            </option>
            {suitesConJerarquia.map((suite) => (
              <option key={getEntityId(suite)} value={getEntityId(suite)}>{suite.name}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            {tsaSelected
              ? 'Incluye documentos herenciaGlobal del tenant y reglas del catálogo (GET listar reglas). Si solo hay reglas, elige una para usarla como techo; los checks puedes marcarlos después.'
              : 'Selecciona tenantGlobal para resolver su catálogo y luego filtrar por suite.'}
          </p>
        </div>
      </div>
    );
  }
  if (esTG) {
    const herenciasTG = getHerenciaGlobalOpcionesParaTG();
    const corporativosDelTG = getCorporativosDelTG();
    const heredaSelVal = getFieldValue(endpoint.id, 'heredaGlobal').trim();
    const corpSelVal = getFieldValue(endpoint.id, 'tenantCorporativoScope').trim();
    const loadingCorp = !!tenantCorpLoadingByEndpoint[endpoint.id];
    const corpError = String(tenantCorpErrorByEndpoint[endpoint.id] || '').trim();
    const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
    return (
      <div className="space-y-2">
        <div>
          <Label>Herencia de referencia (techo)</Label>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
            value={heredaSelVal}
            onChange={(e) => setFieldValue(endpoint.id, 'heredaGlobal', e.target.value)}
          >
            <option value="">{herenciasTG.length ? 'Selecciona herencia (opcional)' : 'Sin herencias asignadas'}</option>
            {herenciasTG.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">Opcional: limita vistas/acciones al techo de tu herenciaGlobal.</p>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label>TenantCorporativo *</Label>
            {tgId && (
              <button
                type="button"
                className="text-xs text-info-foreground hover:underline disabled:opacity-50"
                disabled={loadingCorp}
                onClick={() => fetchTenantCorporativosByGlobal(endpoint.id, tgId)}
              >
                {loadingCorp ? <Precarga variante="linea" mensaje="Cargando" /> : 'Recargar'}
              </button>
            )}
          </div>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
            value={corpSelVal}
            disabled={loadingCorp}
            onChange={(e) => manejadores.alCambiarCorporativoDestino(e, tgId)}
          >
            <option value="">
              {loadingCorp ? 'Cargando corporativos...' : corporativosDelTG.length ? 'Selecciona corporativo' : 'Sin corporativos disponibles'}
            </option>
            {corporativosDelTG.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          {corpError && <p className="mt-1 text-xs text-destructive-foreground">{corpError}</p>}
        </div>
      </div>
    );
  }

  return null;

}
