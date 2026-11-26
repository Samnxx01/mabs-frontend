import Precarga from '@/app/presentation/components/common/Precarga';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import ParametrizacionGenyProcent from '../../ParametrizacionGenyProcent/ParametrizacionGenyProcent';
import { Loader2, Network } from 'lucide-react';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { ALCANCE_MULTINIVEL_LABEL } from '../../hooks/dashboardTipos';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardMultinivelCard); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardMultinivelCard({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { esSuperAdmin, activeTenantGlobalId, activeTenantLabel, tenantsGlobalesDelSa, selectorValor, handleSelectorMultinivel, saveModoReferir, tenantsGlobales, loadingTenants, selectedTenantGlobalId, setSelectedTenantGlobalId, modoReferir, alcanceMultinivel, setRecargaAlcance, setAlcanceDialogOpen, setAlcanceDraft, tgSuperAdminMap, superAdminsLista, selectedSuperAdminId, setSelectedSuperAdminId, loadingParametrizacion, savingModoReferir } = ctx;
  const superAdminSeleccionado = superAdminsLista.find((sa) => sa.id === selectedSuperAdminId) ?? null;
  return (
      <Card className="shadow-lg border-border">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-2">
            <Network className="h-5 w-5 text-primary" />
            <CardTitle>Parametrizacion multinivel</CardTitle>
            {superAdminSeleccionado && <Badge variant="outline">SA: {superAdminSeleccionado.label}</Badge>}
            {activeTenantLabel
              ? <Badge variant="secondary">TG: {activeTenantLabel}</Badge>
              : !superAdminSeleccionado && <Badge variant="outline">Sin tenant seleccionado</Badge>
            }
          </div>
          <p className="text-sm text-muted-foreground">
            Configura las generaciones y porcentajes de comision del sistema de referidos multinivel para el TenantSuperAdmin o TenantGlobal activo.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {esSuperAdmin && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full max-w-sm">
                <Select value={selectorValor} onValueChange={handleSelectorMultinivel} disabled={loadingTenants}>
                  <SelectTrigger>
                    {loadingTenants
                      ? <span className="flex items-center gap-2 text-sm text-muted-foreground"><Precarga variante="linea" mensaje="Cargando tenants" /></span>
                      : <SelectValue placeholder="Selecciona un TenantSuperAdmin o TenantGlobal" />
                    }
                  </SelectTrigger>
                  <SelectContent>
                    {superAdminsLista.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>TenantSuperAdmin</SelectLabel>
                        {superAdminsLista.map((sa) => (
                          <SelectItem key={`SA:${sa.id}`} value={`SA:${sa.id}`}>{sa.label}</SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {tenantsGlobales.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>TenantGlobal</SelectLabel>
                        {tenantsGlobales.map((tg) => {
                          const tenantId = adminEntityId(tg);
                          const saLabel = tgSuperAdminMap[tenantId]?.label;
                          return (
                            <SelectItem key={`TG:${tenantId}`} value={`TG:${tenantId}`}>
                              {tg.razon_social ?? tg.titulo ?? tenantId}{saLabel ? ` · ${saLabel}` : ''}
                            </SelectItem>
                          );
                        })}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {(selectedTenantGlobalId || selectedSuperAdminId) && (
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground"
                  onClick={() => { setSelectedTenantGlobalId(null); setSelectedSuperAdminId(null); }}>
                  Limpiar
                </Button>
              )}
            </div>
          )}
          {activeTenantGlobalId ? (
            <div className="space-y-4">
              <Card>
                <CardContent className="pt-5 pb-4 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">Modo de referidos</p>
                      <p className="text-xs text-muted-foreground">Define quien puede generar enlaces de referido en este TenantGlobal.</p>
                    </div>
                    {(loadingParametrizacion || savingModoReferir) && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground shrink-0" />}
                  </div>
                  <div className="flex gap-2">
                    {(['TODOS', 'SELECCION', 'INHABILITADO'] as const).map((modo) => (
                      <Button key={modo} size="sm" variant={modoReferir === modo ? 'default' : 'outline'}
                        disabled={loadingParametrizacion || savingModoReferir}
                        onClick={() => void saveModoReferir(modo)} className="flex-1 text-xs">
                        {modo === 'TODOS' && 'Todos'}{modo === 'SELECCION' && 'Seleccion'}{modo === 'INHABILITADO' && 'Inhabilitado'}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {modoReferir === 'TODOS' && 'Todos los usuarios del tenant pueden generar referidos.'}
                    {modoReferir === 'SELECCION' && 'Solo los usuarios con permiso individual pueden referir.'}
                    {modoReferir === 'INHABILITADO' && 'Ningun usuario puede generar referidos en este tenant.'}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-5 pb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">Alcance del TenantGlobal</p>
                    <p className="text-xs text-muted-foreground">
                      {esSuperAdmin
                        ? 'Define si este TenantGlobal puede solo visualizar o también editar la parametrizacion multinivel.'
                        : 'Permiso que tu SuperAdmin te dio sobre la parametrizacion multinivel.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={alcanceMultinivel === 'VER' ? 'outline' : 'secondary'}>
                      {ALCANCE_MULTINIVEL_LABEL[alcanceMultinivel]}
                    </Badge>
                    <AuditoriaCrudButton
                      entidad="ALCANCE_MULTINIVEL"
                      entidadId={activeTenantGlobalId ? adminEntityIdForPath(activeTenantGlobalId) : undefined}
                      titulo={`Auditoría del alcance de ${activeTenantLabel ?? 'este TenantGlobal'}`}
                    />
                    {esSuperAdmin && (
                      <Button size="sm" variant="outline" disabled={loadingParametrizacion}
                        onClick={() => { setAlcanceDraft(alcanceMultinivel); setAlcanceDialogOpen(true); }}>
                        Parametrizar alcance
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
              <ParametrizacionGenyProcent
                scope={esSuperAdmin ? 'SUPER_ADMIN' : 'TENANT_GLOBAL'}
                alcance={alcanceMultinivel}
                tenantSuperAdminId={selectedSuperAdminId}
                tenantGlobalId={activeTenantGlobalId}
                onAlcanceGuardado={() => setRecargaAlcance((n) => n + 1)}
                tenantLabel={activeTenantLabel}
              />
            </div>
          ) : esSuperAdmin && superAdminSeleccionado ? (
            <div className="space-y-4">
              <Card>
                <CardContent className="pt-5 pb-4 space-y-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">TenantGlobal de {superAdminSeleccionado.label}</p>
                    <p className="text-xs text-muted-foreground">
                      Elige un TenantGlobal para definir su alcance (visualizar, editar o total) y su modo de referidos.
                    </p>
                  </div>
                  {tenantsGlobalesDelSa.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Este TenantSuperAdmin aun no tiene TenantGlobal asociados.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {tenantsGlobalesDelSa.map((tg) => {
                        const tenantId = adminEntityId(tg);
                        return (
                          <Button key={tenantId} size="sm" variant="outline" className="text-xs"
                            onClick={() => setSelectedTenantGlobalId(tenantId)}>
                            {tg.razon_social ?? tg.titulo ?? tenantId}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
              <ParametrizacionGenyProcent scope="SUPER_ADMIN" tenantSuperAdminId={selectedSuperAdminId} tenantLabel={superAdminSeleccionado.label} />
            </div>
          ) : esSuperAdmin && (
            <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground text-center">
              Selecciona un TenantSuperAdmin o TenantGlobal para gestionar sus niveles de generacion y porcentajes.
            </div>
          )}
        </CardContent>
      </Card>
  );
}
