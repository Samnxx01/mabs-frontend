import {
idsDePoliticas,
politicaMarcada,
suitesConVistasDeHerencia
} from '@/app/services/gobernanza/formulario/camposTenant';
import {
esActorDiosRaizPorAlgunaFila,
politicasSegunReglaTecho,
} from '@/app/services/gobernanza/reglasRolDios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import React from 'react';
import { DiosReglaAlcanceTenantsPanel } from "@/app/presentation/pages/admin/gobernanza/DiosReglaAlcanceTenantsPanel";
import { resolverSecurityPlatformDesdeTenantSa } from "@/app/presentation/pages/admin/gobernanza/diosReglaAyudaHelpers";
import type { CamposGobernanza } from "@/app/presentation/pages/admin/gobernanza/GobernanzaCamposTypes";
import {
findReglaPlataformaPorSuperAdmin,
getEntityId,
type HeredaGlobalOption
} from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaPureHelpers";
import type { EndpointSpec } from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaTypes";

export function renderCampoDiosPermisos(campos: CamposGobernanza, field: EndpointSpec['fields'][number]): React.ReactNode | undefined {
  const { contextos, jerarquiaSaCounters, politicasRuntimeCatalog, ruleCatalog, rutasJerarquia, suiteSelByEndpoint, tenantGlobalActor, tenantGlobalSelects, tenantGlobales, tenantSuperAdminsJerarquiaCounters, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, dominioPorSaMap, setReglasPoliticasRuntimeSel, setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, setFieldValue, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, getFieldValue, getHeredaOptionsPermitidasPorTenantGlobal, getPermisosCatalog, getReglasPoliticasRuntimeSel, getTenantGlobalOptionsForPermUsuario, getCorporativoByHerencia, renderHerenciaSelectionBuilder, renderPermisosBuilder, buildDiosReglaSaMetasMap, consultaReglasGlobalesRamaCorporativo, diosReglaAlcanceFormularioEditable, politicaRuntimeId, politicaRuntimeLabel, resolveDominioTenatPorSa, toggleReglaPoliticaRuntime, applySuiteCatalogSelection, actorEsTenantGlobalScope, actorEsTenantSuperAdmin, endpoint, manejadores } = campos;

        if ((endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') && field.name === 'tenantSuperAdmin') {
          const diosMetas = Array.from(buildDiosReglaSaMetasMap().values());
          return (
            <div key={field.name}>
              <DiosReglaAlcanceTenantsPanel
                endpointId={endpoint.id}
                disabled={!diosReglaAlcanceFormularioEditable(endpoint)}
                metas={diosMetas}
                jwtSaId={String(tenantGlobalActor?.tenantSuperAdminId || '')}
                tenantsSel={getDiosReglaTenantsSel(endpoint.id)}
                usuariosPorTenantSel={getDiosReglaUsuariosPorTenantSel(endpoint.id)}
                onTenantsChange={setDiosReglaTenantsSelFor}
                onUsuariosChange={setDiosReglaUsuariosPorTenantFor}
                resolveDominioSa={(saId) => resolveDominioTenatPorSa(dominioPorSaMap, saId)}
              />
            </div>
          );
        }

        if ((endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') && field.name === 'contexto') {
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                disabled={!diosReglaAlcanceFormularioEditable(endpoint)}
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)}
              >
                <option value="">Por defecto (contexto view activo en servidor)</option>
                {contextos.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          );
        }

        if (
          (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
          (field.name === 'dominioTenatGlobales' || field.type === 'dominioDinamico')
        ) {
          const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
          const selectedSa =
            getDiosReglaTenantsSel(endpoint.id)[0] ||
            getFieldValue(endpoint.id, 'tenantSuperAdmin').trim() ||
            jwtSa;
          const dominioResuelto =
            getFieldValue(endpoint.id, field.name).trim() ||
            resolveDominioTenatPorSa(dominioPorSaMap, selectedSa);
          const tenantsSelCount = getDiosReglaTenantsSel(endpoint.id).length;
          return (
            <div key={field.name}>
              <Label>{field.label}</Label>
              <Input
                className="mt-1 bg-muted/40 font-mono text-sm"
                readOnly
                disabled
                value={dominioResuelto}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Dominio apisDominios del tenant SuperAdmin seleccionado
                {tenantsSelCount > 1 ? ` (${tenantsSelCount} tenants con el mismo dominio)` : ''}.
                {!dominioResuelto ? ' El tenant no tiene apisDominios parametrizado.' : ''}
              </p>
            </div>
          );
        }

        if (
          (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
          field.name === 'securityPlatform'
        ) {
          const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
          const selectedSa =
            getDiosReglaTenantsSel(endpoint.id)[0] ||
            getFieldValue(endpoint.id, 'tenantSuperAdmin').trim() ||
            jwtSa;
          const spAuto = resolverSecurityPlatformDesdeTenantSa(
            selectedSa,
            tenantSuperAdminsJerarquiaCounters,
            tenantGlobalSelects.nvlGeneracionTenant || [],
          );
          // Con DIOS (acceso libre / plataforma) el campo no se lista: no aporta nada que parametrizar.
          // Solo es informativo; el valor que viaja en el POST se resuelve aparte en runEndpointLogic.
          if (spAuto) return null;
          const spLabel = 'false — regla tenant (techo jerárquico)';
          return (
            <div key={field.name}>
              <Label>{field.label}</Label>
              <Input
                className="mt-1 bg-muted/40 font-mono text-sm"
                readOnly
                disabled
                value={spLabel}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Resuelto desde tenantsupertenants.nvlGeneracionTenant → generacionglobalnvlrolesconfigs.securityPlatform
                {selectedSa ? ` (tenant ${selectedSa.slice(-8)})` : ''}.
              </p>
            </div>
          );
        }

        if (
          (endpoint.id === 'perm-admin-tenant-global-desactivar' || endpoint.id === 'perm-admin-tenant-global-eliminar') &&
          (field.name === 'id' || field.name === 'tenantGlobal' || field.name === 'herenciaAsociada')
        ) {
          return null;
        }

        if (field.type === 'permisos') {
          if (
            endpoint.id === 'perm-admin-tenant-global' ||
            PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) ||
            endpoint.id === 'tenant-crear-global-reglas' ||
            endpoint.id === 'tenant-actualizar-global-reglas'
          ) {
            return <div key={field.name}>{renderHerenciaSelectionBuilder(endpoint)}</div>;
          }
          return <div key={field.name}>{renderPermisosBuilder(endpoint)}</div>;
        }

        if (field.type === 'politicasRuntime') {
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

        if (endpoint.id === 'perm-usuario-tenant-global' && field.name === 'heredaGlobal') {
          const esSuperAdmin = actorEsTenantSuperAdmin();
          const esTenantGlobal = actorEsTenantGlobalScope();

          // ── Rama: TenantGlobal ──────────────────────────────────────────
          if (esTenantGlobal) {
            const tgOptions = getTenantGlobalOptionsForPermUsuario();
            const tgSelected = getFieldValue(endpoint.id, 'tenantGlobalScope').trim()
              || String(tgOptions[0]?.id || '');
            const herenciasDisponibles = getHeredaOptionsPermitidasPorTenantGlobal(tgSelected);
            const hayHerencias = herenciasDisponibles.length > 0;
            return (
              <div key={field.name}>
                <Label>TenantGlobal *</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={tgSelected}
                  onChange={(e) => manejadores.alCambiarTgPermisoPropio(e)}
                >
                  <option value="">{tgOptions.length ? 'Selecciona tenantGlobal' : 'Sin tenantGlobal asignado'}</option>
                  {tgOptions.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                </select>

                <Label className="mt-2 block">{field.label} {field.required ? '*' : ''}</Label>
                <select
                  className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                  value={getFieldValue(endpoint.id, field.name)}
                  onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)}
                  disabled={!tgSelected}
                >
                  <option value="">
                    {!tgSelected
                      ? 'Selecciona tenantGlobal primero'
                      : hayHerencias
                      ? 'Selecciona herencia'
                      : 'Sin herencias para este tenantGlobal'}
                  </option>
                  {herenciasDisponibles.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
                </select>

                {(() => {
                  const selectedHereda = getFieldValue(endpoint.id, field.name).trim();
                  const corporativo = selectedHereda ? getCorporativoByHerencia(selectedHereda) : null;
                  if (!corporativo) return null;
                  return (
                    <div className="mt-2 rounded-md border border-border bg-muted/50 px-3 py-2">
                      <p className="text-xs font-medium text-muted-foreground">Corporativo asociado</p>
                      <p className="text-sm text-foreground">{corporativo}</p>
                    </div>
                  );
                })()}

                <p className="mt-1 text-xs text-muted-foreground">
                  {hayHerencias
                    ? 'Selecciona la herencia global a asignar.'
                    : tgSelected ? 'Este tenantGlobal no tiene herencias globales disponibles.' : ''}
                </p>
              </div>
            );
          }

          // ── Rama: TenantGlobal (listado completo para SuperAdmin) ──────
          const tgOptionsAll: HeredaGlobalOption[] = tenantGlobales.map((t) => ({ id: t.id, label: t.label }));
          const tsaSelected = getFieldValue(endpoint.id, 'tenantGlobalScope').trim()
            || String(tgOptionsAll[0]?.id || '');
          const herenciasDisponibles = getHeredaOptionsPermitidasPorTenantGlobal(tsaSelected);
          const hayHerencias = herenciasDisponibles.length > 0;
          return (
            <div key={field.name}>
              <Label>TenantGlobal *</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={tsaSelected}
                  onChange={(e) => manejadores.alCambiarTgPermisoListado(e)}
                  disabled={!esSuperAdmin}
              >
                <option value="">{esSuperAdmin ? 'Selecciona tenantGlobal' : 'Sin acceso'}</option>
                {tgOptionsAll.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
              </select>

              <Label className="mt-2 block">{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)}
                disabled={!esSuperAdmin || !hayHerencias}
              >
                <option value="">
                  {!esSuperAdmin ? 'Sin acceso' : !tsaSelected ? 'Selecciona tenantGlobal primero' : hayHerencias ? 'Selecciona herencia parametrizada' : 'Sin herencias parametrizadas disponibles'}
                </option>
                {herenciasDisponibles.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
              </select>

              {(() => {
                const selectedHereda = getFieldValue(endpoint.id, field.name).trim();
                const { vistasCatalogo: vcSuite } = selectedHereda ? getPermisosCatalog(endpoint.id) : { vistasCatalogo: [] };
                const suitesConJerarquia = suitesConVistasDeHerencia(rutasJerarquia, vcSuite as { id: string }[], selectedHereda);
                const suiteDisabled = !esSuperAdmin || !tsaSelected || !selectedHereda;
                return (
                  <>
                    <Label className="mt-2 block">Suite</Label>
                    <select
                      className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                      value={suiteSelByEndpoint[endpoint.id] || ''}
                      onChange={(e) => {
                        applySuiteCatalogSelection(endpoint.id, e.target.value);
                      }}
                      disabled={suiteDisabled}
                    >
                      <option value="">
                        {!esSuperAdmin
                          ? 'Sin acceso'
                          : !tsaSelected
                          ? 'Selecciona tenantSuperAdmin primero'
                          : !selectedHereda
                          ? 'Selecciona primero una herencia'
                          : suitesConJerarquia.length
                          ? 'Selecciona suite para filtrar vistas'
                          : 'Sin suites con jerarquía disponibles'}
                      </option>
                      {suitesConJerarquia.map((suite) => (
                        <option key={getEntityId(suite)} value={getEntityId(suite)}>{suite.name}</option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {!esSuperAdmin
                        ? 'Sin acceso de ejecución.'
                        : !selectedHereda
                        ? 'Elige primero la herencia global para habilitar el filtro por suite.'
                        : 'Filtra las vistas por suite y módulo según la herencia seleccionada.'}
                    </p>
                  </>
                );
              })()}
            </div>
          );
        }
  return undefined;
}
