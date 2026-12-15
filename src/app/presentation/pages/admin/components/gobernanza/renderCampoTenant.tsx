import Precarga from '@/app/presentation/components/common/Precarga';
import {
primerUsuarioDe,
resumenJwtActor,
saIdDeOpcionScope,
separarOpcionesPorScope,
superAdminConUsuario,
tenantGlobalesConElPropio,
valorSegunScope
} from '@/app/services/gobernanza/formulario/camposTenant';
import { opcionesContextoRegla } from '@/app/services/gobernanza/formulario/contextoRegla';
import { Label } from '@/components/ui/label';
import React from 'react';
import type { CamposGobernanza } from "@/app/presentation/pages/admin/gobernanza/GobernanzaCamposTypes";
import {
isTenantSuperAdminScopeOption,
renderTenantGlobalSelectOptionGroups
} from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaPureHelpers";
import type { EndpointSpec } from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaTypes";
import { UsuarioHerenciaEstado } from "@/app/presentation/pages/admin/gobernanza/UsuarioHerenciaEstado";
import { UsuariosNoPrincipalesSelect } from "@/app/presentation/pages/admin/gobernanza/UsuariosNoPrincipalesSelect";

export function renderCampoTenant(campos: CamposGobernanza, field: EndpointSpec['fields'][number]): React.ReactNode | undefined {
  const { contextos, herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, loadingData, loadingUsuarios, ruleCatalog, tenantActualizarPrefillLoading, tenantCorpErrorByEndpoint, tenantCorpLoadingByEndpoint, tenantGlobalActor, tenantGlobales, tenantSuperAdminsJerarquiaCounters, usuariosDisponibles, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, TENANT_SUPERADMIN_SCOPE_PREFIX, saJerarquiaConCorporativo, tenantActualizarLoadedIdRef, tenantUpdateTargets, setSyncInfoByEndpoint, setFieldValue, getDiosReglaUsuariosPorTenantSel, getFieldValue, getReglasFiltradasPorTenant, getTenantCorporativoOptions, getTenantGlobalOptions, resolveSaJerarquiaMetasVisibles, renderHerenciaAsociadaDetalle, endpointDisponibleParaScope, applyHerenciaAsociadaSelection, applyPermAdminTenantGlobalSelection, applyRuleToForm, actorEsTenantGlobalScope, actorEsTenantSuperAdmin, endpoint, manejadores } = campos;

        if (field.name === 'tenantGlobal' || field.name === 'tenantGlobalId') {
          if (
            (endpoint.id === 'perm-admin-tenant-global' || PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) &&
            field.name === 'tenantGlobal'
          ) {
            const tenantOptions = getTenantGlobalOptions(endpoint.id);
            const { scopeOpts } = separarOpcionesPorScope(tenantOptions);
            const current = getFieldValue(endpoint.id, field.name).trim();
            const { scopeVal } = valorSegunScope(current);
            const resumenJwt = resumenJwtActor(tenantGlobalActor);
            const usarComboJerarquiaUnificado =
              endpoint.id === 'perm-admin-tenant-global-actualizar-sa' ||
              (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) &&
                ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA.has(endpoint.id));
            const ocultarSelectorSuperAdmin =
              endpoint.id === 'perm-admin-tenant-global-actualizar-tg';
            if (usarComboJerarquiaUnificado) {
              return (
                <div key={field.name} className="space-y-3">
                  <div className="rounded-lg border border-success/80 bg-success/50 p-3">
                    <Label className="text-foreground">Tenant global / rama SuperAdmin</Label>
                    <p className="mb-2 text-[11px] text-muted-foreground">
                      Elige la rama Tenant SuperAdmin (sesión DIOS) o un tenant global. Al seleccionar se listan herencias
                      y el catálogo de vistas para actualizar permisos.
                    </p>
                    <select
                      className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={current}
                      onChange={(e) => applyPermAdminTenantGlobalSelection(endpoint.id, field.name, e.target.value)}
                    >
                      <option value="">— Selecciona tenant SuperAdmin o global —</option>
                      {renderTenantGlobalSelectOptionGroups(
                        tenantOptions,
                        resolveSaJerarquiaMetasVisibles(endpoint.id),
                      )}
                    </select>
                  </div>
                  {resumenJwt ? (
                    <p className="text-xs text-muted-foreground">
                      {resumenJwt}
                    </p>
                  ) : null}
                  {!loadingData && tenantOptions.length === 0 ? (
                    <p className="text-xs text-warning-foreground">
                      No hay opciones de tenant cargadas. Pulsa Recargar datos API.
                    </p>
                  ) : null}
                </div>
              );
            }
            return (
              <div key={field.name} className="space-y-4">
                {scopeOpts.length > 0 && !ocultarSelectorSuperAdmin ? (
                  <div className="rounded-lg border border-warning/80 bg-warning/50 p-3">
                    <Label className="text-foreground">Tenant SuperAdmin (jerarquía)</Label>
                    <p className="mb-2 text-[11px] text-muted-foreground">
                      Cada opción es un tenantSuperTenant del árbol; el usuario RegisUsu enlazado usa perfilSuperAdmin (metadatos en counters).
                    </p>
                    <select
                      className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={scopeVal}
                      onChange={(e) => applyPermAdminTenantGlobalSelection(endpoint.id, field.name, e.target.value)}
                    >
                      <option value="">— Ninguno: elige «Tenant global» abajo —</option>
                      {scopeOpts.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                    {(() => {
                      if (!scopeVal || !isTenantSuperAdminScopeOption(scopeVal)) return null;
                      const saId = scopeVal.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length);
                      const meta = superAdminConUsuario(tenantSuperAdminsJerarquiaCounters, saId);
                      if (!meta) return null;
                      return (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Usuario del SuperAdmin (RegisUsu · perfilSuperAdmin):{' '}
                          <span className="font-medium text-foreground">
                            {[meta.codigoJerarquia, meta.usuarioNombre, meta.usuarioCorreo].filter(Boolean).join(' · ')}
                          </span>
                        </p>
                      );
                    })()}
                  </div>
                ) : null}
                {(() => {
                  const saIdUsuarios = saIdDeOpcionScope(scopeVal, TENANT_SUPERADMIN_SCOPE_PREFIX);
                  const usuarioHerencia = primerUsuarioDe(getDiosReglaUsuariosPorTenantSel(endpoint.id), saIdUsuarios);
                  return (
                    <div className="space-y-2 rounded-lg border border-success/80 bg-success/50 p-3">
                      <UsuariosNoPrincipalesSelect
                        tenantSuperAdminId={saIdUsuarios}
                        onChange={(usuarioId) => manejadores.alElegirUsuarioHerencia(usuarioId, saIdUsuarios, scopeVal)}
                      />
                      <UsuarioHerenciaEstado tenantSuperAdminId={saIdUsuarios} usuarioId={usuarioHerencia} />
                    </div>
                  );
                })()}
                {resumenJwt ? (
                  <p className="text-xs text-muted-foreground">
                    {resumenJwt}
                  </p>
                ) : null}
                {!loadingData && tenantOptions.length === 0 ? (
                  <p className="text-xs text-warning-foreground">
                    No hay opciones de tenant cargadas. Pulsa Recargar datos API.
                  </p>
                ) : null}
              </div>
            );
          }
          const tenantOptions = getTenantGlobalOptions(endpoint.id);
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                disabled={
                  endpoint.id === 'tenant-crear-global-reglas' &&
                  !endpointDisponibleParaScope(endpoint)
                }
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => manejadores.alCambiarTenantCampo(e, field)}
              >
                <option value="">
                  {loadingData ? 'Cargando tenants...' : 'Selecciona tenant'}
                </option>
                {tenantOptions.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              {endpoint.id === 'tenant-crear-global-reglas' ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {saJerarquiaConCorporativo
                    ? 'Jerarquía con corporativo en counters: solo tenant globales de tu rama SA (codigoPadre).'
                    : 'SA sin corporativo en counters (rama sin codigoPadre / modo libre): ves todos los tenant globales existentes y sus sub-ramas materializadas.'}
                </p>
              ) : null}
              {(() => {
                const tgSel = getFieldValue(endpoint.id, field.name).trim();
                if (!tgSel || !isTenantSuperAdminScopeOption(tgSel)) return null;
                const saId = tgSel.startsWith(TENANT_SUPERADMIN_SCOPE_PREFIX)
                  ? tgSel.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length)
                  : '';
                const meta = superAdminConUsuario(tenantSuperAdminsJerarquiaCounters, saId);
                if (!meta) return null;
                return (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Usuario del SuperAdmin seleccionado (RegisUsu · perfilSuperAdmin):{' '}
                    <span className="font-medium text-foreground">
                      {[meta.usuarioNombre, meta.usuarioCorreo].filter(Boolean).join(' · ')}
                    </span>
                  </p>
                );
              })()}
              {(endpoint.id === 'tenant-crear-global-reglas')
                ? (() => {
                  const tgSelLoc = getFieldValue(endpoint.id, field.name).trim();
                  const esTgReal = tgSelLoc && !isTenantSuperAdminScopeOption(tgSelLoc);
                  const listaLoc = usuariosDisponibles[endpoint.id] || [];
                  const cargandoLoc = !!loadingUsuarios[endpoint.id];
                  const soloConsulta = !endpointDisponibleParaScope(endpoint);
                  if (esTgReal) {
                    return (
                      <div className="mt-2 space-y-1 rounded-md border border-info/10 bg-info/70 px-2 py-1.5">
                        <p className="text-[11px] font-semibold text-info-foreground">
                          Usuarios en la rama de este tenant global
                          {soloConsulta ? (
                            <span className="ml-1 font-normal text-muted-foreground">(solo consulta)</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-info-foreground/90">
                          {cargandoLoc && listaLoc.length === 0
                            ? 'Sincronizando lista con el organigrama…'
                            : `${listaLoc.length} usuario${listaLoc.length === 1 ? '' : 's'} de tenant global en esta rama (sin rama SuperAdmin del árbol ni roles DIOS/SuperAdmin). Nombre/apellidos si hay perfil en jerarquía; si no, correo.`}
                        </p>
                        {listaLoc.length > 0 ? (
                          <p className="text-[11px] text-muted-foreground line-clamp-2">
                            {listaLoc
                              .slice(0, 5)
                              .map((u) => u.label)
                              .join(' · ')}
                            {listaLoc.length > 5 ? ` · +${listaLoc.length - 5} más` : ''}
                          </p>
                        ) : null}
                        <details className="text-[10px] text-muted-foreground">
                          <summary className="cursor-pointer text-foreground/80">Detalle técnico (alcance JWT / counters)</summary>
                          <p className="mt-1">
                            Mismas ramas que «Usuarios tenant»:{' '}
                            <code className="rounded bg-muted px-0.5">tenantScope</code> y TG desde{' '}
                            <code className="rounded bg-muted px-0.5">tenantJerarquiaCountersGlobal</code>, sub–TG en árbol.
                          </p>
                        </details>
                      </div>
                    );
                  }
                  return (
                    <>
                      <details className="mt-1 text-xs text-muted-foreground">
                        <summary className="cursor-pointer font-medium text-foreground">Nota: jerarquía tenant global</summary>
                        <p className="mt-1">
                          Al elegir un tenant global concreto se listan aquí los usuarios de esa rama (mismo criterio que «Usuarios tenant»).
                        </p>
                      </details>
                      {tenantSuperAdminsJerarquiaCounters.length > 0 ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">SuperAdmin (tenantSuperTenant / selects): </span>
                          {tenantSuperAdminsJerarquiaCounters.map((s) =>
                            s.usuarioNombre
                              ? `${s.codigoJerarquia || 'SA'} · ${s.usuarioNombre}${s.usuarioCorreo ? ` (${s.usuarioCorreo})` : ''}`
                              : s.label
                          ).join(' · ')}
                        </p>
                      ) : null}
                    </>
                  );
                })()
                : null}
              {endpoint.id === 'tenant-crear-global-reglas'
                ? (() => {
                    const tgSel = getFieldValue(endpoint.id, field.name).trim();
                    const esTgReal = Boolean(tgSel && !isTenantSuperAdminScopeOption(tgSel));
                    const opcionesReglas = getReglasFiltradasPorTenant(endpoint.id);
                    const plantillaVal = getFieldValue(endpoint.id, 'reglaPlantillaId').trim();
                    return (
                      <div className="mt-2 space-y-1 rounded-md border border-info/10 bg-info/70 px-2 py-2">
                        <Label className="text-xs font-semibold text-info-foreground">
                          Reglas ya creadas para este tenant global
                        </Label>
                        <select
                          className="mt-0.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                          value={plantillaVal}
                          disabled={!esTgReal || loadingData}
                          onChange={(e) => {
                            const next = e.target.value.trim();
                            setFieldValue(endpoint.id, 'reglaPlantillaId', next);
                            if (next) applyRuleToForm(endpoint.id, next);
                          }}
                        >
                          <option value="">
                            {!esTgReal
                              ? 'Selecciona un tenant global (ID Mongo) para ver sus reglas'
                              : opcionesReglas.length === 0
                                ? 'No hay reglas «view» en catálogo para este tenant — puedes crear una nueva'
                                : 'Opcional: elige una regla para copiar contexto y permisos al formulario'}
                          </option>
                          {opcionesReglas.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <p className="text-[10px] leading-snug text-muted-foreground">
                          Misma fuente que{' '}
                          <span className="font-medium text-foreground">GET /api/config/tenant/listar/reglas</span>, filtrada
                          por el tenant elegido. No envía el id al crear: solo rellena contexto y permisos; el POST crea una
                          regla nueva.
                        </p>
                      </div>
                    );
                  })()
                : null}
              {!loadingData && tenantOptions.length === 0 ? (
                <p className="mt-1 text-xs text-warning-foreground">
                  No hay tenants globales cargados. Pulsa "Recargar datos API".
                </p>
              ) : null}
            </div>
          );
        }

        if (field.name === 'herenciaAsociada' && PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) {
          const options = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
          const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
          const selectedId = getFieldValue(endpoint.id, field.name).trim();
          const selectedRow = (herenciaAsociadaDataByEndpoint[endpoint.id] || {})[selectedId];
          const selectedFuente = String(selectedRow?.fuenteHerencia || 'tenantGlobal').trim();
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setFieldValue(endpoint.id, field.name, nextId);
                  applyHerenciaAsociadaSelection(endpoint.id, nextId);
                }}
                disabled={!tenantGlobalSelected}
              >
                <option value="">
                  {!tenantGlobalSelected
                    ? 'Selecciona tenant global primero'
                    : options.length
                    ? 'Selecciona herencia'
                    : 'Sin herencias asociadas'}
                </option>
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              {selectedId ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Fuente heredada:{' '}
                  <span className="font-semibold">
                    {selectedFuente === 'regla'
                      ? 'catálogo de reglas (vista previa; no es documento herencia)'
                      : selectedFuente === 'tenantSuperAdmin'
                        ? 'tenantSuperAdmin (DIOS)'
                        : 'tenantGlobal'}
                  </span>
                </p>
              ) : null}
              <p className="mt-2 text-[11px] text-muted-foreground">
                La herencia se valida al abrir esta pestaña y al ejecutar la sincronización principal.
              </p>
            </div>
          );
        }

        if (field.name === 'tenantCorporativo' && endpoint.id === 'perm-admin-tenant-global') {
          const options = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
          const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
          const selectedId = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
          return (
            <div key={field.name}>
              <Label>Herencia asociada</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={selectedId}
                onChange={(e) => manejadores.alCambiarHerenciaConCorporativo(e)}
                disabled={!tenantGlobalSelected}
              >
                <option value="">
                  {!tenantGlobalSelected
                    ? 'Selecciona tenant global primero'
                    : options.length
                    ? 'Selecciona herencia asociada'
                    : 'Sin herencias asociadas'}
                </option>
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              {endpoint.id !== 'perm-admin-tenant-global' && (
                <>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Se usa la herencia como base de vistas y acciones para parametrizar.
                  </p>
                  {renderHerenciaAsociadaDetalle(endpoint.id)}
                </>
              )}
            </div>
          );
        }

        if (field.name === 'tenantCorporativo' && PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) {
          const options = getTenantCorporativoOptions(endpoint.id);
          const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
          const loadingCorp = !!tenantCorpLoadingByEndpoint[endpoint.id];
          const tenantCorpError = String(tenantCorpErrorByEndpoint[endpoint.id] || '').trim();
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => {
                  setFieldValue(endpoint.id, field.name, e.target.value);
                  setSyncInfoByEndpoint((prev) => ({ ...prev, [endpoint.id]: null }));
                }}
                disabled={!tenantGlobalSelected}
              >
                <option value="">
                  {loadingCorp ? 'Cargando corporativos...' : 'Sin tenant corporativo'}
                </option>
                {options.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Opcional. Si seleccionas tenant corporativo, se usa bajo el tenant global elegido.
              </p>
              {tenantCorpError ? (
                <p className="mt-1 text-xs text-destructive-foreground">
                  Error cargando corporativos: {tenantCorpError}
                </p>
              ) : null}
            </div>
          );
        }

        if (field.name === 'contextoDefi') {
          const { soloContextoViewTenant, opcionesCtx, ctxResolved } = opcionesContextoRegla({
            endpointId: endpoint.id, fieldName: field.name, contextos, getFieldValue, ruleCatalog,
          });
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={ctxResolved}
                onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)}
              >
                <option value="">Selecciona contexto</option>
                {opcionesCtx.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              {soloContextoViewTenant ? (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Solo contexto <span className="font-medium text-foreground">view</span> (tenant global / interfaz). No se ofrece{' '}
                  <span className="font-medium text-foreground">api</span> en este flujo.
                </p>
              ) : null}
              {soloContextoViewTenant && opcionesCtx.length === 0 ? (
                <p className="mt-1 text-xs text-warning-foreground">
                  No hay contextos «view» activos. Comprueba parametrización de contextos o recarga datos API.
                </p>
              ) : null}
            </div>
          );
        }

        if (
          ['tenant-actualizar-global', 'tenant-superadmin-desactivar', 'tenant-superadmin-eliminar'].includes(endpoint.id) &&
          field.name === 'id'
        ) {
          const actorEsTenantSuperAdminScope = actorEsTenantSuperAdmin();
          const actorEsTenantGlobal = actorEsTenantGlobalScope();
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-11 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm"
                value={getFieldValue(endpoint.id, field.name)}
                onChange={(e) => {
                  tenantActualizarLoadedIdRef.current = '';
                  setFieldValue(endpoint.id, field.name, e.target.value);
                }}
              >
                <option value="">
                  {loadingData ? 'Cargando opciones...' : 'Selecciona Tenant SA de tu rama'}
                </option>
                {tenantUpdateTargets.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                {actorEsTenantSuperAdminScope
                  ? 'Scope tenantSuperAdmin: solo aparecen SA descendientes y subdescendientes. DIOS raíz sin codigoPadre ve todos los SA activos.'
                  : actorEsTenantGlobal
                  ? 'Scope tenantGlobal: solo puedes seleccionar tu tenantGlobal y sus nodos corporativos descendientes.'
                  : 'El listado se resuelve desde tu scope actual.'}
              </p>
              {!loadingData && !tenantUpdateTargets.length ? (
                <p className="mt-1 text-xs text-warning-foreground">
                  No hay Tenant SA disponibles para esta acción con tu alcance actual.
                </p>
              ) : null}
              {tenantActualizarPrefillLoading ? (
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando parametros del tenant" /></p>
              ) : null}
            </div>
          );
        }

        if (endpoint.id === 'tenant-global-actualizar-propio' && field.name === 'id') {
          const actorTenantGlobalId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
          const actorEsTgPuro = Boolean(actorTenantGlobalId) && !actorEsTenantSuperAdmin();
          const opcionesConPropio = tenantGlobalesConElPropio(tenantGlobales, actorTenantGlobalId);
          return (
            <div key={field.name} className="rounded-xl border border-border bg-card/60 p-4">
              <Label>{actorEsTgPuro ? 'Tenant Global autenticado' : 'Tenant Global a actualizar'} *</Label>
              <select
                className="mt-2 h-11 w-full rounded-xl border border-input bg-card px-3 text-sm shadow-sm"
                value={getFieldValue(endpoint.id, field.name) || (actorEsTgPuro ? actorTenantGlobalId : '')}
                disabled={actorEsTgPuro || loadingData}
                onChange={(e) => {
                  tenantActualizarLoadedIdRef.current = '';
                  setFieldValue(endpoint.id, field.name, e.target.value);
                }}
              >
                <option value="">{loadingData ? 'Cargando Tenant Global...' : 'Selecciona un Tenant Global'}</option>
                {opcionesConPropio.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-muted-foreground">
                {actorEsTgPuro
                  ? 'El destino está bloqueado al Tenant Global contenido en tu JWT.'
                  : 'Solo aparecen Tenant Global visibles dentro de tu jerarquía autorizada.'}
              </p>
              {tenantActualizarPrefillLoading ? (
                <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando configuración actual" /></p>
              ) : null}
            </div>
          );
        }
  return undefined;
}
