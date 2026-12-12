import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { Label } from '@/components/ui/label';
import { renderTenantGlobalSelectOptionGroups, isTenantSuperAdminScopeOption } from '../parametrosGobernanzaPureHelpers';
import { resumenJwtActor, soloTenantGlobalesReales } from '@/app/services/gobernanza/formulario/camposTenant';

type Props = Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'manejadores'>;

/** Filtros de la consulta de herencias de permisos. */
function GobernanzaCamposHerenciasListar({ contexto, endpoint, manejadores }: Props) {
  const { herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, tenantCorpErrorByEndpoint, tenantGlobalActor, setFieldValue, getFieldValue, getTenantCorporativoOptions, getTenantGlobalOptions, resolveSaJerarquiaMetasVisibles, renderHerenciaAsociadaDetalle } = contexto;
  const tenantOptions = getTenantGlobalOptions(endpoint.id);
  const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
  const resumenJwt = resumenJwtActor(tenantGlobalActor);
  const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
  const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
  const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
  const tenantCorpError = String(tenantCorpErrorByEndpoint[endpoint.id] || '').trim();
  const tenantCorpSel = getFieldValue(endpoint.id, 'tenantCorporativo').trim();
  const corpOptionsListar = getTenantCorporativoOptions(endpoint.id);
  const tgEsMongoReal = Boolean(tenantGlobalSelected) && !isTenantSuperAdminScopeOption(tenantGlobalSelected);
  return (
    <div className="space-y-3">
      <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] leading-snug text-muted-foreground">
        Elige la rama Tenant SuperAdmin o un tenant global. Los permisos y acciones se validan en servidor según{' '}
        <code className="rounded bg-muted px-1">tenantjerarquiacounters</code> (sin mostrar rangos jerárquicos al usuario).
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label>Tenant global / rama SuperAdmin</Label>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
            value={tenantGlobalSelected}
            onChange={(e) => manejadores.alCambiarTenantListarHerencias(e)}
          >
            <option value="">
              Sin filtro TG/SA explícito en la URL (el servidor aplica solo el alcance del JWT)
            </option>
            {renderTenantGlobalSelectOptionGroups(
              tenantOptions,
              resolveSaJerarquiaMetasVisibles(endpoint.id),
            )}
          </select>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            Si ves el mismo nombre o correo más de una vez, no es un duplicado: cada fila es un{' '}
            <span className="font-medium text-foreground">Tenant SuperAdmin distinto</span> (código SA-0001,
            SA-0002, sufijo …id). Un usuario puede administrar varias ramas. Los TG (SA-0002-TG-0004…) son
            tenants globales bajo esa rama.
          </p>
          {resumenJwt ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {resumenJwt}
            </p>
          ) : null}
        </div>
        <div>
          <Label>Herencia asociada</Label>
          <select
            className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm disabled:opacity-50"
            value={herenciaSelected}
            onChange={(e) => manejadores.alCambiarHerenciaListada(e, herenciaById)}
            disabled={!tenantGlobalSelected}
          >
            <option value="">
              {!tenantGlobalSelected
                ? 'Opcional: elige un TG o un SA del combo para filtrar'
                : herenciaOptions.length
                ? 'Todas las herencias del ámbito seleccionado'
                : 'Sin herencia persistida: elige una regla del catálogo ([REGLA CAT])'}
            </option>
            {herenciaOptions.map((h) => (
              <option key={h.id} value={h.id}>
                {h.label}
              </option>
            ))}
          </select>
          {tenantCorpError ? (
            <p className="mt-1 text-xs text-destructive-foreground">
              Error cargando herencias: {tenantCorpError}
            </p>
          ) : null}
        </div>
      </div>
      {tgEsMongoReal ? (
        <div>
          <Label>Tenant corporativo (opcional · query GET)</Label>
          <select
            className="mt-1 h-10 w-full max-w-lg rounded-md border border-input px-3 text-sm"
            value={tenantCorpSel}
            onChange={(e) => setFieldValue(endpoint.id, 'tenantCorporativo', e.target.value)}
          >
            <option value="">Todos los corporativos permitidos para ese TG</option>
            {corpOptionsListar.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Si eliges uno, el GET envía <code className="rounded bg-muted px-1">tenantCorporativo</code> y el servidor filtra
            herencias de ese corporativo (validado contra tu jerarquía).
          </p>
        </div>
      ) : null}
      {renderHerenciaAsociadaDetalle(endpoint.id)}
    </div>
  );

}

/** Asignaciones a tenant global: filtro y herencia a visualizar. */
function GobernanzaCamposHerenciasAsignadas({ contexto, endpoint, manejadores }: Props) {
  const { herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, getFieldValue, getTenantGlobalOptions, renderHerenciaAsociadaDetalle } = contexto;
  const tenantOptions = soloTenantGlobalesReales(getTenantGlobalOptions(endpoint.id));
  const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
  const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
  const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
  const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <Label>Tenant global</Label>
        <select
          className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
          value={tenantGlobalSelected}
          onChange={(e) => manejadores.alCambiarTenantListarAsignaciones(e)}
        >
          <option value="">Todos los tenant globales del contexto JWT</option>
          {tenantOptions.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <Label>Herencia asociada (visual)</Label>
        <select
          className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
          value={herenciaSelected}
          onChange={(e) => manejadores.alCambiarHerenciaVisual(e, herenciaById)}
          disabled={!tenantGlobalSelected}
        >
          <option value="">
            {!tenantGlobalSelected
              ? 'Selecciona tenant global primero'
              : herenciaOptions.length
              ? 'Selecciona herencia asociada'
              : 'Sin herencias asociadas'}
          </option>
          {herenciaOptions.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
        </select>
      </div>
      {renderHerenciaAsociadaDetalle(endpoint.id)}
    </div>
  );

}

/** Desactivar o eliminar: elegir el tenant global y la herencia afectada. */
function GobernanzaCamposHerenciasBaja({ contexto, endpoint, manejadores }: Props) {
  const { herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, getFieldValue, getTenantGlobalOptions, renderHerenciaAsociadaDetalle } = contexto;
  const tenantOptions = getTenantGlobalOptions(endpoint.id);
  const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
  const herenciaSelected = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
  const herenciaOptions = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
  const herenciaById = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <Label>Tenant global</Label>
        <select
          className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
          value={tenantGlobalSelected}
          onChange={(e) => manejadores.alCambiarTenantBaja(e)}
        >
          <option value="">Selecciona tenant global</option>
          {tenantOptions.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <Label>Herencia asociada</Label>
        {!tenantGlobalSelected ? (
          <p className="mt-2 text-xs text-muted-foreground">Selecciona tenant global primero</p>
        ) : herenciaOptions.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">Sin herencias asociadas</p>
        ) : (
          <div className="mt-1 max-h-48 overflow-y-auto rounded-md border border-input divide-y">
            {herenciaOptions.map((h) => (
              <label
                key={h.id}
                className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-muted/50 ${herenciaSelected === h.id ? 'bg-muted' : ''}`}
              >
                <input
                  type="radio"
                  name={`herencia-${endpoint.id}`}
                  value={h.id}
                  checked={herenciaSelected === h.id}
                  onChange={() => manejadores.alElegirHerenciaBaja(h, herenciaById)}
                  className="accent-primary"
                />
                <span className="flex-1 truncate">{h.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
      {renderHerenciaAsociadaDetalle(endpoint.id)}
    </div>
  );

}

/** Selectores de herencia según el endpoint; el resto de formularios no pinta nada aquí. */
export function GobernanzaCamposHerencias(props: Props) {
  const { endpoint } = props;
  if (endpoint.id === 'perm-listar-herencias') return GobernanzaCamposHerenciasListar(props);
  if (endpoint.id === 'perm-admin-tenant-global-listar') return GobernanzaCamposHerenciasAsignadas(props);
  if (endpoint.id === 'perm-admin-tenant-global-desactivar' || endpoint.id === 'perm-admin-tenant-global-eliminar') return GobernanzaCamposHerenciasBaja(props);
  return null;
}
