import { estadoSelectorTenant,usaSelectoresDeTenant } from '@/app/services/gobernanza/formulario/nivelTenant';
import { estadoReglaActualizar } from '@/app/services/gobernanza/formulario/reglaActualizar';
import { alternarIds } from '@/app/services/gobernanza/formulario/tablaReglaDios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import React from 'react';
import type { CamposGobernanza } from "@/app/presentation/pages/admin/gobernanza/GobernanzaCamposTypes";
import {
isTenantSuperAdminScopeOption,
normalizePermisoRefId
} from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaPureHelpers";
import type { EndpointSpec } from "@/app/presentation/pages/admin/gobernanza/parametrosGobernanzaTypes";
import { ReglasActualizarSaAlcancePanel } from "@/app/presentation/pages/admin/gobernanza/ReglasActualizarSaAlcancePanel";
import { UsuariosNoPrincipalesSelect } from "@/app/presentation/pages/admin/gobernanza/UsuariosNoPrincipalesSelect";

export function renderCampoNivelRegla(campos: CamposGobernanza, field: EndpointSpec['fields'][number]): React.ReactNode | undefined {
  const { jerarquiaSaCounters, loadingData, ruleCatalog, saFilterByEndpoint, tenantActualizarPrefillLoading, tenantFilterByEndpoint, tenantGlobalActor, tenantGlobalSelects, tenantGlobales, tenantSuperAdminsJerarquiaCounters, saJerarquiaConCorporativo, tenantActualizarLabelsRef, setDeltaByEndpoint, setReglasPoliticasRuntimeSel, setTenantFilterByEndpoint, setCatalogSelectionFor, setDiosReglaUsuariosPorTenantFor, setFieldValue, setPermisos, getFieldValue, getReglasFiltradasPorTenant, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, resolveSaJerarquiaMetasVisibles, cargarUsuariosParaEndpoint, actualizarReglasGlobalesSoloLectura, findReglaJerarquiaPorSa, permiteReglaDiosEnActualizarReglasGlobales, reglaSinTenantGlobalMaterializado, seleccionarReglaParametrizadaPorTenantActualizar, applyRuleToForm, aplicarUsuariosDesdeJerarquiaRef, actorEsTenantCorporativoScope, actorEsTenantGlobalScope, actorEsTenantSuperAdmin, endpoint, manejadores } = campos;

        if (usaSelectoresDeTenant(endpoint.id, field.name)) {
          const estado = estadoSelectorTenant({
            endpointId: endpoint.id,
            field,
            tenantGlobalSelects,
            actorEsTenantGlobalScope,
            actorEsTenantCorporativoScope,
            actorEsTenantSuperAdmin,
            getFieldValue,
            saJerarquiaConCorporativo,
            tenantGlobalActor,
            jerarquiaSaCounters,
            tenantActualizarLabelsRef,
            loadingData,
            tenantActualizarPrefillLoading,
          });
          if (estado.oculto) return null;
          if (estado.autoCorpLabel !== undefined) {
            return (
              <div key={field.name}>
                <p className="mt-1 rounded-md border border-success/20 bg-success/10 px-3 py-2 text-xs text-success-foreground">
                  Se usará: <span className="font-medium">{estado.autoCorpLabel}</span>
                </p>
              </div>
            );
          }
          const {
            actorEsTenantSuperAdminScope,
            actorEsTenantGlobalPuro,
            nvlMetaEsCero,
            nvlEsLibre,
            nvlEsTenantGlobal,
            nvlEsTenantCorporativo,
            ownerTypeBloqueadoPorScope,
            disabled,
            isAccionUsuarioMulti,
            selectedMultiValues,
            optionsRender,
            selectsLoading,
          } = estado;

          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              {isAccionUsuarioMulti ? (
                <div className="mt-1 rounded-lg border border-input bg-card p-2">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFieldValue(endpoint.id, field.name, optionsRender.map((opt) => opt.id).join(','))}
                    >
                      Seleccionar todas
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFieldValue(endpoint.id, field.name, '')}
                    >
                      Limpiar
                    </Button>
                    <span className="ml-auto rounded bg-muted px-2 py-1 text-xs text-foreground">
                      Seleccionadas: {selectedMultiValues.length}
                    </span>
                  </div>
                  <div className="max-h-40 overflow-auto rounded-md border border-border bg-muted/50 p-2">
                    {optionsRender.map((opt) => {
                      const checked = selectedMultiValues.includes(opt.id);
                      return (
                        <label key={opt.id} className="mb-1 flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-card">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setFieldValue(endpoint.id, field.name, alternarIds(selectedMultiValues, [opt.id], e.target.checked).join(','));
                            }}
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <select
                  className={`mt-1 h-11 w-full rounded-xl border px-3 text-sm shadow-sm transition-colors ${
                    field.name === 'nvlGeneracionTenant'
                      ? 'border-destructive/30 bg-destructive/60 font-medium text-foreground focus:border-destructive/50'
                      : 'border-input bg-card'
                  }`}
                  value={getFieldValue(endpoint.id, field.name)}
                  onChange={(e) => {
                    manejadores.alCambiarSelectorTenant(field.name, e.target.value, actorEsTenantGlobalPuro);
                  }}
                  disabled={disabled}
                >
                  <option value="">
                    {selectsLoading ? 'Cargando opciones...' : `Selecciona ${field.label.toLowerCase()}`}
                  </option>
                  {optionsRender.map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              )}
              {field.name === 'nvlGeneracionTenant' ? (
                <p className="mt-1 text-xs text-destructive-foreground">
                  Modelo 3:3 — una config activa por catálogo NVL (0/1/2) en{' '}
                  <span className="font-semibold">generacionglobalnvlrolesconfigs</span>.
                  {!selectsLoading ? (
                    <>
                      {' '}
                      Configs activas: {(tenantGlobalSelects.nvlGeneracionTenant || []).length} · visibles: {optionsRender.length}
                    </>
                  ) : null}
                </p>
              ) : null}
              {isAccionUsuarioMulti ? <p className="mt-1 text-xs text-muted-foreground">Selecciona una o varias acciones.</p> : null}
              {!selectsLoading && optionsRender.length === 0 ? (
                <p className="mt-1 text-xs text-warning-foreground">
                  {field.name === 'nvlGeneracionTenant'
                    ? (tenantGlobalSelects.nvlGeneracionTenant || []).length === 0
                      ? 'No hay filas activas en generacionglobalnvlrolesconfigs. Ve a Parametrización → NVL jerarquía global, crea NVL 0/1/2, pulsa Parametrizar en cada uno y luego Recargar datos API aquí.'
                      : 'No hay niveles visibles para tu scope JWT. Sesión tenantGlobal: solo NVL ≥ 1; tenantCorporativo: solo NVL 2; tenantSuperAdmin: según configs activas en generacionglobalnvlrolesconfigs.'
                    : field.name === 'coporativo' && nvlEsLibre && !actorEsTenantSuperAdminScope
                    ? 'NVL 0 / LIBRE: con scope solo tenantGlobal no se asocia corporativo aquí; sube a tenantSuperAdmin o usa la ruta con código de jerarquía.'
                    : field.name === 'coporativo' && nvlEsLibre && actorEsTenantSuperAdminScope
                      ? 'NVL 0 / LIBRE con tenantSuperAdmin: puedes asociar corporativo; jerarquía y secuencia se resuelven del scope JWT.'
                      : field.name === 'coporativo' && nvlEsLibre
                        ? 'Para NVL LIBRE no se requiere corporativo.'
                        : field.name === 'coporativo' &&
                            (nvlEsTenantGlobal || nvlEsTenantCorporativo) &&
                            !saJerarquiaConCorporativo
                          ? 'Selecciona un corporativo de la lista (tu tenantSuperAdmin aún no tiene corporativo en counters).'
                          : 'Sin opciones para este campo. Verifica rol `tenantSuperAdmin` o la configuracion del nivel.'}
                </p>
              ) : null}
              {field.name === 'coporativo' && nvlMetaEsCero && actorEsTenantSuperAdminScope && optionsRender.length > 0 ? (
                <p className="mt-1 text-xs text-success-foreground">
                  NVL 0: corporativo opcional. Si eliges uno, debe ser coherente con tu rama; el alta sigue validando codigo de jerarquia en backend según scope.
                </p>
              ) : null}
              {ownerTypeBloqueadoPorScope ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  `ownerType` solo puede ajustarlo un usuario con scope `tenantSuperAdmin`.
                </p>
              ) : null}
              {field.name === 'tenantGlobalRef' && actorEsTenantGlobalPuro ? (
                <p className="mt-1 text-xs text-info-foreground">
                  Flujo puro <span className="font-semibold">tenantGlobal</span>: la referencia queda amarrada a tu propio tenantGlobal y solo afecta tu rama descendente.
                </p>
              ) : null}
              {field.name === 'tenantGlobalRef' && actorEsTenantSuperAdminScope ? (
                <p className="mt-1 text-xs text-info-foreground">
                  Flujo <span className="font-semibold">tenantSuperAdmin -&gt; tenantGlobal</span>: puedes parametrizar sobre tenantGlobales visibles dentro de tu jerarquía.
                </p>
              ) : null}
            </div>
          );
        }

        if (field.name === 'x-regla-id') {
          let reglasFiltradas = getReglasFiltradasPorTenant(endpoint.id);
          const actorTsaJwt = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
          const actorTgJwt = String(tenantGlobalActor?.tenantGlobalId || '').trim();
          const actorTcJwt = String(tenantGlobalActor?.tenantCorporativoId || '').trim();

          if (endpoint.id === 'tenant-actualizar-global-reglas') {
            const estadoRegla = estadoReglaActualizar({
              endpointId: endpoint.id,
              reglasIniciales: reglasFiltradas,
              actorTsaJwt,
              saFilterByEndpoint,
              tenantFilterByEndpoint,
              ruleCatalog,
              loadingData,
              permiteReglaDiosEnActualizarReglasGlobales,
              actualizarReglasGlobalesSoloLectura,
              getTenantGlobalesOpcionesPorSaActualizar,
              getFieldValue,
              findReglaJerarquiaPorSa,
              reglaSinTenantGlobalMaterializado,
              resolveSaJerarquiaMetasVisibles,
            });
            reglasFiltradas = estadoRegla.reglasFiltradas;
            const {
              saSel,
              tenantFiltro,
              soloLecturaActualizarGlobales,
              opcionesTenantGlobal,
              reglaCargadaId,
              reglaPorSa,
              modoSaSinTg,
              tenantComboBloqueado,
              saOpciones,
            } = estadoRegla;
            return (
              <div key={field.name} className="space-y-3">
                <ReglasActualizarSaAlcancePanel
                  actorTsaJwt={actorTsaJwt}
                  actorTgJwt={actorTgJwt}
                  actorTcJwt={actorTcJwt}
                  saJerarquiaConCorporativo={saJerarquiaConCorporativo}
                  jerarquiaSaCounters={jerarquiaSaCounters}
                  tenantSuperAdminsJerarquiaCounters={tenantSuperAdminsJerarquiaCounters}
                  saOptions={saOpciones}
                  selectedSaId={saSel}
                  onSaChange={(nextSa) => manejadores.alCambiarSaReglas(nextSa)}
                  tenantGlobales={tenantGlobales}
                  tenantGlobalRefs={tenantGlobalSelects.tenantGlobalRef || []}
                  selectedTenantGlobalId={tenantFiltro}
                />
                {soloLecturaActualizarGlobales ? (
                  <div className="rounded-md border border-border bg-card/70 px-3 py-2 text-xs text-muted-foreground">
                    <span className="font-semibold">Modo consulta: </span>
                    tu JWT tiene corporativo en tenantJerarquiaCounter. Elige un tenant global de tu rama para ver la
                    regla parametrizada (vistas, acciones y políticas). No se valida contra el techo del SA padre ni
                    puedes guardar cambios desde este flujo.
                  </div>
                ) : null}
                {/* El flujo de actualización de reglas se resuelve exclusivamente por SA. */}
                {false && <div>
                  <Label>Tenant global {modoSaSinTg ? '' : '*'}</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={tenantFiltro}
                    disabled={tenantComboBloqueado}
                    onChange={(e) => {
                      const nextTenant = e.target.value;
                      setTenantFilterByEndpoint((prev) => ({ ...prev, [endpoint.id]: nextTenant }));
                      setFieldValue(endpoint.id, field.name, '');
                      setDeltaByEndpoint((prev) => {
                        const next = { ...prev };
                        delete next[endpoint.id];
                        return next;
                      });
                      setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
                      setPermisos(endpoint.id, [{ vistaId: '', accionId: [] }]);
                      setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpoint.id]: [] }));
                      if (nextTenant && !isTenantSuperAdminScopeOption(nextTenant)) {
                        aplicarUsuariosDesdeJerarquiaRef(endpoint.id, nextTenant);
                        void cargarUsuariosParaEndpoint(endpoint.id, nextTenant);
                        seleccionarReglaParametrizadaPorTenantActualizar(endpoint.id, nextTenant);
                      }
                    }}
                  >
                    <option value="">
                      {modoSaSinTg
                        ? 'Regla jerarquía por SA (sin tenant global materializado)'
                        : !saSel
                        ? 'Primero selecciona un SuperAdmin'
                        : tenantComboBloqueado
                          ? 'Sin tenant global en la rama de este SA'
                          : loadingData
                            ? 'Cargando tenants…'
                            : 'Selecciona tenant global'}
                    </option>
                    {opcionesTenantGlobal.map((t, tgIdx) => {
                      const tgOptId = normalizePermisoRefId(t.id);
                      if (!tgOptId) return null;
                      return (
                        <option key={tgOptId || `tg-opt-${tgIdx}`} value={tgOptId}>{t.label}</option>
                      );
                    })}
                  </select>
                  {saSel && tenantComboBloqueado && !loadingData && !modoSaSinTg && !soloLecturaActualizarGlobales ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      El SuperAdmin elegido no tiene regla global (view) con tenant materializado. Crea la regla desde «Crear reglas globales» o sincroniza jerarquía.
                    </p>
                  ) : null}
                  {modoSaSinTg ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Regla parametrizada por SuperAdmin (generacionTenatGlobales). No requiere tenant global en counters — edita vistas y permisos abajo.
                    </p>
                  ) : null}
                </div>}
                <div className="rounded-md border border-border bg-card/70 px-3 py-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Alcance por SA: </span>
                  la regla se consulta y actualiza por el TenantSuperAdmin seleccionado. Este flujo no requiere tenantGlobal.
                </div>
                <div>
                  <Label>{field.label} {field.required ? '*' : ''}</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                    value={getFieldValue(endpoint.id, field.name)}
                    disabled={!saSel || (!reglaCargadaId && !reglaPorSa && reglasFiltradas.length === 0)}
                    onChange={(e) => {
                      const selected = e.target.value;
                      setFieldValue(endpoint.id, field.name, selected);
                      if (selected) applyRuleToForm(endpoint.id, selected);
                    }}
                  >
                    <option value="">
                      {reglaPorSa || reglaCargadaId
                        ? reglasFiltradas.length === 0
                          ? 'No hay reglas view para este alcance'
                          : 'Selecciona regla a actualizar'
                        : soloLecturaActualizarGlobales
                          ? tenantFiltro
                            ? 'Selecciona regla parametrizada de tu rama (solo lectura)'
                            : 'Primero selecciona un tenant global de tu rama'
                          : 'Primero selecciona un SuperAdmin con regla'}
                    </option>
                    {reglasFiltradas.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                  {tenantFiltro && !reglasFiltradas.length ? (
                    <p className="mt-1 text-xs text-warning-foreground">
                      No hay reglas con contexto view para este tenant en tu alcance JWT. Sincroniza jerarquía o crea la regla primero.
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    ID encriptado según listar reglas. Reglas con contexto{' '}
                    <span className="font-medium text-foreground">view</span>
                    {permiteReglaDiosEnActualizarReglasGlobales()
                      ? ' (incluye regla DIOS del SA sin tenant global si tu JWT no tiene corporativo)'
                      : ' (tenant global) — sin DIOS ni solo contexto api'}
                    .
                  </p>
                </div>
                <UsuariosNoPrincipalesSelect
                  tenantSuperAdminId={saSel}
                  disabled={soloLecturaActualizarGlobales}
                  onChange={(usuarioId) => setDiosReglaUsuariosPorTenantFor(endpoint.id, saSel, usuarioId ? [usuarioId] : [])}
                />
              </div>
            );
          }

          if (
            endpoint.id === 'tenant-desactivar-global-reglas' ||
            endpoint.id === 'tenant-eliminar-global-reglas'
          ) {
            const tenantFiltro = tenantFilterByEndpoint[endpoint.id] || '';
            const opcionesTenantGlobal = getTenantGlobalOptions(endpoint.id);
            return (
              <div key={field.name} className="space-y-3">
                <div>
                  <Label>Tenant global *</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                    value={tenantFiltro}
                    onChange={(e) => manejadores.alCambiarTenantFiltroReglas(e, field)}
                  >
                    <option value="">
                      {loadingData ? 'Cargando tenants…' : 'Selecciona tenant global'}
                    </option>
                    {opcionesTenantGlobal.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                  {!loadingData && !opcionesTenantGlobal.length ? (
                    <p className="mt-1 text-xs text-warning-foreground">
                      Sin tenants en tu alcance JWT. Pulsa «Recargar datos API».
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {saJerarquiaConCorporativo
                      ? 'Jerarquía con corporativo en counters: solo tenant globales de tu rama SA (codigoPadre).'
                      : 'SA sin corporativo en counters (rama sin codigoPadre / modo libre): ves todos los tenant globales existentes y sus sub-ramas materializadas.'}
                  </p>
                </div>
                <div>
                  <Label>{field.label} {field.required ? '*' : ''}</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                    value={getFieldValue(endpoint.id, field.name)}
                    disabled={!tenantFiltro}
                    onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)}
                  >
                    <option value="">
                      {tenantFiltro
                        ? endpoint.id === 'tenant-desactivar-global-reglas'
                          ? 'Selecciona regla a desactivar'
                          : 'Selecciona regla a eliminar'
                        : 'Primero selecciona un tenant'}
                    </option>
                    {reglasFiltradas.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                  {tenantFiltro && !reglasFiltradas.length ? (
                    <p className="mt-1 text-xs text-warning-foreground">
                      No hay reglas con contexto view para este tenant en tu alcance JWT. Sincroniza jerarquía o crea la regla primero.
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    ID encriptado según listar reglas. Solo reglas con contexto{' '}
                    <span className="font-medium text-foreground">view</span> (tenant global), igual que en crear/actualizar — sin DIOS ni solo contexto{' '}
                    <span className="font-medium text-foreground">api</span>.
                  </p>
                </div>
              </div>
            );
          }

          return null;
        }

        if (field.type === 'textarea' || field.type === 'json') {
          return (
            <div key={field.name}>
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <Textarea rows={4} className="mt-1 font-mono text-xs" value={getFieldValue(endpoint.id, field.name)} onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)} placeholder={field.placeholder} />
            </div>
          );
        }

        return (
          <div key={field.name}>
            <Label>{field.label} {field.required ? '*' : ''}</Label>
            <Input className="mt-1" value={getFieldValue(endpoint.id, field.name)} onChange={(e) => setFieldValue(endpoint.id, field.name, e.target.value)} placeholder={field.placeholder || `Ingresa ${field.label}`} />
          </div>
        );
  return undefined;
}
