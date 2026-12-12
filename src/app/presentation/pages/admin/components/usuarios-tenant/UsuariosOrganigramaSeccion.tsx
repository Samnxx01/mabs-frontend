import { esAlcanceDeJerarquia, esAlcanceSuperAdmin } from '@/app/services/acceso/alcanceUsuarios';
import { Edit, Users, List } from 'lucide-react';
import { GovernedButton, TENANT_USERS_ACTION_IDS } from '@/app/presentation/actions';
import { BTN_GHOST_ACCENT } from '@/app/utils/buttonStyles';
import { Badge } from '@/components/ui/badge';
import { NodoTenantGlobalCard } from '@/app/presentation/components/admin/usuarios-tenant/NodoTenantGlobalCard';
import { OrganigramaColumn, OrganigramaConector } from '@/app/presentation/components/admin/usuarios-tenant/JerarquiaOrganigrama';
import { type CorpNode, type TenantGlobalInfo, type TenantUsuario } from '@/app/services/tenantUsuariosService';
import { RESPONSIVE_ACTION_BUTTON } from '../../hooks/usuariosTenantTipos';
import { SaLibreTreeNode } from '../../UsuariosTenantPartes';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';

/** Sección de usuarios del tenant (UsuariosOrganigramaSeccion); solo pinta con el ctx que le entrega `useUsuariosTenant`. */
export function UsuariosOrganigramaSeccion({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { scope, openEditUser, openEditCorp, openEditTG, showSuperAdmins, showCorpSection, tgNodes, hasTenantGlobalTree, tenantSuperTenantsLibres, countSaLibres, countUsuariosSaLibres, ordenSa, ordenCorp, ordenTg, showConnectorSa, showConnectorCorp, setNodoCorp, setModalListadoUsuariosRolCorp, setModalListadoSaTgTc, jerarquia } = ctx;
  return (
      <div id="organigrama-tenant-usuarios" className="mx-auto flex max-w-5xl flex-col scroll-mt-6">
        {showSuperAdmins && (
          <>
            <OrganigramaColumn
              orden={ordenSa}
              titulo={`Super Administradores — sin fila corporativa en counters (${countSaLibres} SA · ${countUsuariosSaLibres} usuarios)`}
                  descripcion="Árbol padre→hijos de tenantSuperTenant (campo parent) en tu alcance JWT, sin fila SA+corporativo en tenantJerarquiaCounter; incluye sub-ramas bajo cada SA raíz."
            >
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Árbol tenantSuperTenant (padre e hijos en esta rama)
                  </p>
                  {countSaLibres === 0 ? (
                    <p className="rounded-lg border border-dashed border-border bg-muted/15 px-4 py-3 text-sm text-muted-foreground">
                      Ningún documento SA en este alcance queda fuera de emisiones con corporativo; las ramas con TG+corporativo aparecen en «Tenant global y ramas».
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {tenantSuperTenantsLibres.map((t) => (
                        <SaLibreTreeNode key={String(t.iud)} nodo={t} nivel={0} />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Usuarios RegisUsu (mismo criterio por tenantSuperAdmin)
                  </p>
                  {countUsuariosSaLibres === 0 ? (
                    <p className="rounded-lg border border-dashed border-border bg-muted/15 px-4 py-3 text-sm text-muted-foreground">
                      Ningún usuario de este alcance queda solo con ramas SA sin corporativo en counters.
                    </p>
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border bg-background divide-y divide-border shadow-inner">
                      {jerarquia!.superAdmins.map((sa) => (
                        <div key={sa.iud} className="flex items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-muted/40">
                          <div className="flex items-center gap-2">
                            <div
                              className={`h-2 w-2 rounded-full ${
                                sa.estado === true || sa.estado === 'activo' ? 'bg-success' : 'bg-muted-foreground'
                              }`}
                            />
                            <span className="text-muted-foreground">{sa.correo}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="default" className="text-xs">{sa.rol ?? 'SUPER_ADMIN'}</Badge>
                            {esAlcanceSuperAdmin(scope) && (
                              <GovernedButton
                                actionId={TENANT_USERS_ACTION_IDS.EDIT_USER}
                                variant="ghost"
                                size="icon"
                                className={`h-7 w-7 ${BTN_GHOST_ACCENT}`}
                                onClick={() => void openEditUser(sa)}
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </GovernedButton>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </OrganigramaColumn>
            {showConnectorSa && <OrganigramaConector />}
          </>
        )}

        {showCorpSection && (
          <>
            <OrganigramaColumn
              orden={ordenCorp}
              titulo={`Usuarios con rol corporativo (${jerarquia?.usuariosRolCorporativo?.length ?? 0})`}
              descripcion="Operadores con roles corporativos visibles en el alcance del árbol (entre SA y tenant global)."
              headerAction={
                <div className="grid w-full grid-cols-1 gap-1.5 sm:flex sm:w-auto sm:flex-wrap">
                  <GovernedButton
                    actionId={TENANT_USERS_ACTION_IDS.VIEW_HIERARCHY}
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-auto min-h-8 w-full whitespace-normal text-center text-xs sm:w-auto"
                    onClick={() => setModalListadoSaTgTc(true)}
                  >
                    <List className="h-3.5 w-3.5 mr-1.5" />
                    Listar usuarios Tenant SA, TG y TC
                  </GovernedButton>
                  <GovernedButton
                    actionId={TENANT_USERS_ACTION_IDS.VIEW_CORPORATE}
                    type="button"
                    size="sm"
                    variant="default"
                    className="h-auto min-h-8 w-full whitespace-normal text-center text-xs sm:w-auto"
                    onClick={() => setModalListadoUsuariosRolCorp(true)}
                  >
                    <Users className="h-3.5 w-3.5 mr-1.5" />
                    Listar usuarios
                  </GovernedButton>
                </div>
              }
            >
              {(jerarquia?.usuariosRolCorporativo?.length ?? 0) === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground rounded-lg border border-dashed border-border bg-muted/15 px-4 py-3">
                    No hay usuarios con rol corporativo visibles en el organigrama.
                    Los afiliados CLIENTE de plataforma global se gestionan desde
                    la parametrización automática de permisos.
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
                    <GovernedButton
                      actionId={TENANT_USERS_ACTION_IDS.VIEW_HIERARCHY}
                      type="button"
                      size="sm"
                      variant="secondary"
                      className={RESPONSIVE_ACTION_BUTTON}
                      onClick={() => setModalListadoSaTgTc(true)}
                    >
                      <List className="h-3.5 w-3.5 mr-1.5" />
                      Listar usuarios Tenant SA, TG y TC
                    </GovernedButton>
                    <GovernedButton
                      actionId={TENANT_USERS_ACTION_IDS.VIEW_CORPORATE}
                      type="button"
                      size="sm"
                      className={RESPONSIVE_ACTION_BUTTON}
                      onClick={() => setModalListadoUsuariosRolCorp(true)}
                    >
                      <Users className="h-3.5 w-3.5 mr-1.5" />
                      Listar usuarios
                    </GovernedButton>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-border bg-background divide-y divide-border shadow-inner">
                  {jerarquia!.usuariosRolCorporativo!.map((u) => (
                    <div key={String(u.iud)} className="flex items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-muted/40">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`h-2 w-2 shrink-0 rounded-full ${
                          u.estado === true || u.estado === 'activo' ? 'bg-success' : 'bg-muted-foreground'
                        }`} />
                        <span className="text-muted-foreground truncate">{u.correo}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="secondary" className="text-xs max-w-[12rem] truncate" title={u.rol ?? ''}>
                          {u.rol ?? 'ROL_CORP'}
                        </Badge>
                        {(esAlcanceDeJerarquia(scope)) && (
                          <GovernedButton
                            actionId={TENANT_USERS_ACTION_IDS.EDIT_USER}
                            variant="ghost"
                            size="icon"
                            className={`h-7 w-7 ${BTN_GHOST_ACCENT}`}
                            onClick={() => void openEditUser(u)}
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </GovernedButton>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </OrganigramaColumn>
            {showConnectorCorp && <OrganigramaConector />}
          </>
        )}

        {hasTenantGlobalTree && (
          <OrganigramaColumn
            orden={ordenTg}
            titulo={`Tenant global y ramas (${tgNodes.length})`}
            descripcion="Por perfil corporativo del TG; vínculo SA↔TG preferente en tenantJerarquiaCountersGlobal (fallback tenantJerarquiaCounter). Lista SA: rama SuperAdmin sin duplicar quien ya tiene rol tenantGlobal en este TG. Código SA–TG; debajo globales, sub-globales y corporativos."
          >
            <div className="space-y-6 border-l-2 border-dashed border-primary/20 pl-3 sm:pl-4">
              {tgNodes.map((tgNode, idx) => (
                <NodoTenantGlobalCard
                  key={tgNode.tenantGlobal?.iud ?? idx}
                  nodo={tgNode}
                  nivel={0}
                  scope={scope as 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO'}
                  onAddUsuario={nodo => setNodoCorp(nodo)}
                  onEditUsuario={(u: TenantUsuario, tg: TenantGlobalInfo | null) => void openEditUser(u, tg)}
                  onEditUsuarioCorp={(u: TenantUsuario, corp: CorpNode) => void openEditCorp(u, corp)}
                  onEditTG={(tg: TenantGlobalInfo) => void openEditTG(tg)}
                />
              ))}
            </div>
          </OrganigramaColumn>
        )}
      </div>
  );
}
