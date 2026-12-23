import { gruposHerenciaSa } from '@/app/services/gobernanza/herenciasPorUsuario';
import { useTomarHerenciaDelRol } from '../hooks/useTomarHerenciaDelRol';
import { useUsuariosArbolSa } from '../hooks/useUsuariosArbolSa';

/** Valor de opción para un usuario sin herencia propia: elegirlo le da la herencia de su rol. */
const PREFIJO_TOMAR_ROL = 'tomar-rol:';
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';
import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { resolverSecurityPlatformDesdeTenantSa } from "../diosReglaAyudaHelpers";
import { DiosReglaAlcanceTenantsPanel } from "../DiosReglaAlcanceTenantsPanel";
import { alternarIds } from '@/app/services/gobernanza/formulario/tablaReglaDios';
import { opcionesContextoRegla } from '@/app/services/gobernanza/formulario/contextoRegla';
import {
tenantGlobalesConElPropio
} from '@/app/services/gobernanza/formulario/camposTenant';
import { estadoSelectorTenant,usaSelectoresDeTenant } from '@/app/services/gobernanza/formulario/nivelTenant';
import { opcionesTenantSaParaEndpoint } from '@/app/services/gobernanza/formulario/opcionesTenantSa';
import { GobernanzaCampoPoliticas } from './GobernanzaCampoPoliticas';
import { GobernanzaCampoHerencia } from './GobernanzaCampoHerencia';
import { GobernanzaCampoTenantGlobal } from './GobernanzaCampoTenantGlobal';
import { GobernanzaCampoRegla } from './GobernanzaCampoRegla';
import { GobernanzaCampoDominiosRegla } from './GobernanzaCampoDominiosRegla';

/** Renderiza campos de esta responsabilidad con el estado existente; no inicia cargas adicionales. */
export function GobernanzaCamposGenericos({ contexto, endpoint, opts, manejadores }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'opts' | 'manejadores'>) {
  const { contextos, herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, jerarquiaSaCounters, loadingData, ruleCatalog, tenantActualizarPrefillLoading, tenantCorpErrorByEndpoint, tenantCorpLoadingByEndpoint, tenantGlobalActor, tenantGlobalSelects, tenantGlobales, tenantSuperAdminsJerarquiaCounters, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, saJerarquiaConCorporativo, tenantActualizarLoadedIdRef, tenantActualizarLabelsRef, tenantUpdateTargets, dominioPorSaMap, setSyncInfoByEndpoint, setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, setFieldValue, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, getFieldValue, getTenantCorporativoOptions, renderHerenciaAsociadaDetalle, renderHerenciaSelectionBuilder, renderPermisosBuilder, buildDiosReglaSaMetasMap, diosReglaAlcanceFormularioEditable, resolveDominioTenatPorSa, applyHerenciaAsociadaSelection, actorEsTenantCorporativoScope, actorEsTenantGlobalScope, actorEsTenantSuperAdmin } = contexto;
  // Recarga las herencias del tenant SA elegido en «Actualizar herencias» después de que un usuario tome la de su rol.
  const { fetchHerenciasConReglasParaTenant } = contexto;
  const { tomar: tomarHerenciaDelRol, procesando: tomandoHerenciaDelRol } = useTomarHerenciaDelRol(() => {
    const tenantElegido = getFieldValue(endpoint.id, 'tenantGlobal').trim();
    if (tenantElegido) fetchHerenciasConReglasParaTenant(endpoint.id, tenantElegido);
  });
  // Usuarios del tenant elegido en «Actualizar herencias», en árbol bajo su principal.
  const tenantHerenciaElegido = getFieldValue(endpoint.id, 'tenantGlobal').trim();
  const saHerenciaElegido = endpoint.id === 'perm-admin-tenant-global-actualizar-sa' && tenantHerenciaElegido.startsWith(TENANT_SUPERADMIN_SCOPE_PREFIX)
    ? tenantHerenciaElegido.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length) : '';
  const usuariosArbolHerencia = useUsuariosArbolSa(saHerenciaElegido);
return <> {!opts?.omitGenericFields ? endpoint.fields.map((field) => {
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
        if (field.type === 'dominiosRegla') return <GobernanzaCampoDominiosRegla key={field.name} contexto={contexto} endpoint={endpoint} field={field} />;
        if (field.type === 'politicasRuntime') return <GobernanzaCampoPoliticas key={field.name} contexto={contexto} endpoint={endpoint} field={field} />;
        if (endpoint.id === 'perm-usuario-tenant-global' && field.name === 'heredaGlobal') return <GobernanzaCampoHerencia key={field.name} contexto={contexto} endpoint={endpoint} field={field} manejadores={manejadores} />;
        if (field.name === 'tenantGlobal' || field.name === 'tenantGlobalId') return <GobernanzaCampoTenantGlobal key={field.name} contexto={contexto} endpoint={endpoint} field={field} manejadores={manejadores} />;
        if (field.name === 'herenciaAsociada' && PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) {
          const todas = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
          const tenantGlobalSelected = getFieldValue(endpoint.id, 'tenantGlobal').trim();
          const selectedId = getFieldValue(endpoint.id, field.name).trim();
          const datos = herenciaAsociadaDataByEndpoint[endpoint.id] || {};
          const selectedRow = datos[selectedId];
          const saId = tenantGlobalSelected.startsWith(TENANT_SUPERADMIN_SCOPE_PREFIX)
            ? tenantGlobalSelected.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length) : '';
          const grupos = saId && endpoint.id === 'perm-admin-tenant-global-actualizar-sa'
            ? gruposHerenciaSa(todas, datos, tenantSuperAdminsJerarquiaCounters.find(sa => sa.id === saId), usuariosArbolHerencia) : [];
          const grupo = grupos.find(g => g.ids.includes(selectedId));
          const options = grupo ? todas.filter(o => grupo.ids.includes(o.id)) : todas;
          const elegir = (id: string) => {
            setFieldValue(endpoint.id, field.name, id);
            applyHerenciaAsociadaSelection(endpoint.id, id);
          };
          const selectedFuente = String(selectedRow?.fuenteHerencia || 'tenantGlobal').trim();
          return (
            <div key={field.name}>
              {grupos.length > 0 && (
                <label className="mb-3 block text-sm font-medium">
                  Usuario a parametrizar
                  <select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={grupo?.ids[0] ?? ''} disabled={tomandoHerenciaDelRol}
                    onChange={e => {
                      const valor = e.target.value;
                      // Usuario sin herencia propia: toma la de su rol y, al recargar, queda listo para editar.
                      if (valor.startsWith(PREFIJO_TOMAR_ROL)) void tomarHerenciaDelRol(valor.slice(PREFIJO_TOMAR_ROL.length), saId);
                      else elegir(valor);
                    }}>
                    <option value="" disabled>Selecciona un usuario o la herencia base</option>
                    {grupos.map((g, i) => {
                      const tomaDelRol = !g.ids.length && Boolean(g.usuarioId);
                      return (
                        <option key={g.ids[0] ?? 'sin-' + i}
                          value={g.ids[0] ?? (tomaDelRol ? PREFIJO_TOMAR_ROL + g.usuarioId : '')}
                          disabled={!g.ids.length && !tomaDelRol}>
                          {g.nombre}{tomaDelRol ? ' · Sin herencia propia: tomar la de su rol' : ''}
                        </option>
                      );
                    })}
                  </select>
                </label>
              )}
              <Label>{field.label} {field.required ? '*' : ''}</Label>
              <select
                className="mt-1 h-10 w-full rounded-md border border-input px-3 text-sm"
                value={selectedId}
                onChange={e => elegir(e.target.value)}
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
          const opcionesTenantSa = opcionesTenantSaParaEndpoint(tenantUpdateTargets, endpoint.id);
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
                {opcionesTenantSa.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                {actorEsTenantSuperAdminScope
                  ? 'Scope tenantSuperAdmin: solo aparecen SA descendientes y subdescendientes. DIOS raíz sin codigoPadre ve todos los SA activos. Con rol DIOS, para actualizar también aparece tu propio tenant.'
                  : actorEsTenantGlobal
                  ? 'Scope tenantGlobal: solo puedes seleccionar tu tenantGlobal y sus nodos corporativos descendientes.'
                  : 'El listado se resuelve desde tu scope actual.'}
              </p>
              {!loadingData && !opcionesTenantSa.length ? (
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
        if (field.name === 'x-regla-id') return <GobernanzaCampoRegla key={field.name} contexto={contexto} endpoint={endpoint} field={field} manejadores={manejadores} />;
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
      }) : null} </>;
}
