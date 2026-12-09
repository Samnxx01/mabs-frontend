import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { Label } from '@/components/ui/label';
import {
isTenantSuperAdminScopeOption,
normalizePermisoRefId
} from "../parametrosGobernanzaPureHelpers";
import { ReglasActualizarSaAlcancePanel } from "../ReglasActualizarSaAlcancePanel";
import { UsuariosNoPrincipalesSelect } from "../UsuariosNoPrincipalesSelect";
import { estadoReglaActualizar } from '@/app/services/gobernanza/formulario/reglaActualizar';


/** Renderiza campos de esta responsabilidad con el estado existente; no inicia cargas adicionales. */
export function GobernanzaCampoRegla({ contexto, endpoint, field, manejadores }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'field' | 'manejadores'>) {
  const { jerarquiaSaCounters, loadingData, ruleCatalog, saFilterByEndpoint, tenantFilterByEndpoint, tenantGlobalActor, tenantGlobalSelects, tenantGlobales, tenantSuperAdminsJerarquiaCounters, saJerarquiaConCorporativo, setDeltaByEndpoint, setReglasPoliticasRuntimeSel, setTenantFilterByEndpoint, setCatalogSelectionFor, setDiosReglaUsuariosPorTenantFor, setFieldValue, setPermisos, getFieldValue, getReglasFiltradasPorTenant, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar, resolveSaJerarquiaMetasVisibles, cargarUsuariosParaEndpoint, actualizarReglasGlobalesSoloLectura, findReglaJerarquiaPorSa, permiteReglaDiosEnActualizarReglasGlobales, reglaSinTenantGlobalMaterializado, seleccionarReglaParametrizadaPorTenantActualizar, applyRuleToForm, aplicarUsuariosDesdeJerarquiaRef } = contexto;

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
