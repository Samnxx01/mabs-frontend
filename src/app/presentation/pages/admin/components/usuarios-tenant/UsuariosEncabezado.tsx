import { History, RefreshCw, Shield, Globe, Plus, CircleHelp, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GovernedButton, TENANT_USERS_ACTION_IDS } from '@/app/presentation/actions';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from 'react-toastify';
import { OrganigramaLegendaInfoButton } from '@/app/presentation/components/admin/usuarios-tenant/JerarquiaOrganigrama';
import { TenantUserActionButtons } from '@/app/presentation/components/admin/usuarios-tenant/TenantUserActionButtons';
import { reconectarSocket } from '@/app/socket/socketService';
import { RESPONSIVE_ACTION_BUTTON } from '../../hooks/usuariosTenantTipos';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';

/** Sección de usuarios del tenant (UsuariosEncabezado); solo pinta con el ctx que le entrega `useUsuariosTenant`. */
export function UsuariosEncabezado({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { realtimeConnected, scope, setModalGlobal, setModalSuperAdmin, setModalRegisUsu, setModalGobernanza, setModalAuditoriaUsuarios, setRetornoGobernanza, jerarquia, refetch, setModalDominios, setMostrarDesactivados, listarDominios } = ctx;
  return (
      <div className="flex flex-col gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-center gap-2 text-center sm:justify-start sm:text-left">
            <h1 className="text-2xl font-bold text-foreground">Usuarios Tenant</h1>
            <Popover>
              <PopoverTrigger asChild>
                <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5">
                  <CircleHelp className="h-4 w-4" /> Ayuda
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[min(calc(100vw-2rem),28rem)] p-4" align="start">
                <p className="font-semibold text-foreground">Alcance del organigrama</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  El organigrama se filtra según el alcance de la sesión (JWT: tenantScope) y el rol.
                  Cada usuario ve únicamente la rama autorizada por su token.
                </p>
                {jerarquia?.jerarquiaAlcance?.tipo === 'SUPER_ADMIN_SOLO_DESCENDIENTES' ? (
                  <p className="mt-2 border-l-2 border-primary/30 pl-3 text-xs text-muted-foreground">
                    Como SuperAdmin, la vista incluye únicamente tu rama descendente desde
                    tenantSuperAdminId; no muestra administradores padre ni ramas paralelas.
                  </p>
                ) : null}
              </PopoverContent>
            </Popover>
          </div>
          <p className="sr-only">
            Organigrama filtrado por el alcance de tu sesión (JWT:{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">tenantScope</code>
            {' '}y rol). Cada usuario ve solo la rama que autoriza su token.
          </p>
          {jerarquia?.jerarquiaAlcance?.tipo === 'SUPER_ADMIN_SOLO_DESCENDIENTES' ? (
            <p className="sr-only">
              Alcance SuperAdmin del JWT: solo tu rama descendente desde{' '}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                tenantSuperAdminId
              </code>{' '}
              (este SA y sub-SA en BD). Sin vista ascendente: no aparecen SA padre ni ramas paralelas.
              {jerarquia.jerarquiaAlcance.ocultarColumnaSaSinJerarquiaCorporativa ? (
                <>
                  {' '}
                  Tu SA tiene jerarquía corporativa en counters: el organigrama muestra solo la rama
                  Tenant global / corporativa materializada, sin la columna de SuperAdmins sin
                  corporativo.
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-wrap xl:items-center xl:justify-center">
          {scope && (
            <Badge variant="outline" className="flex min-h-8 w-full justify-center gap-1 border-primary/30 bg-primary/5 text-primary sm:w-auto">
              <Shield className="h-3.5 w-3.5" />
              {scope}
            </Badge>
          )}
          <OrganigramaLegendaInfoButton />
          {scope && (
            <Button
              className={`${RESPONSIVE_ACTION_BUTTON} ${realtimeConnected ? 'border-emerald-500 text-emerald-700' : 'border-amber-500 text-amber-700'}`}
              variant="outline"
              size="sm"
              onClick={() => {
                if (!realtimeConnected) reconectarSocket();
                toast.info(realtimeConnected
                  ? 'Usuarios y formularios sincronizados en tiempo real.'
                  : 'Reconectando la visualización en tiempo real...');
              }}
            >
              <Radio className={`mr-2 h-4 w-4 ${realtimeConnected ? 'animate-pulse' : ''}`} />
              Tiempo real
            </Button>
          )}
          {scope && (
            <Button className={RESPONSIVE_ACTION_BUTTON} variant="outline" size="sm" onClick={refetch}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualizar
            </Button>
          )}
          <TenantUserActionButtons
            scope={scope}
            onCreateSuperAdmin={() => setModalSuperAdmin(true)}
            onCreateGlobal={() => setModalGlobal(true)}
          />
          {scope === 'SUPER_ADMIN' && (
            <Button className={RESPONSIVE_ACTION_BUTTON} variant="outline" size="sm" onClick={() => setModalRegisUsu(true)}>
              <Plus className="mr-2 h-4 w-4" />Crear RegisUsu
            </Button>
          )}
          {scope === 'SUPER_ADMIN' && (
            <GovernedButton actionId={TENANT_USERS_ACTION_IDS.MANAGE_DOMAINS} className={RESPONSIVE_ACTION_BUTTON} size="sm" variant="outline" onClick={() => { setModalDominios(true); setMostrarDesactivados(false); listarDominios(false); }}>
              <Globe className="h-4 w-4 mr-2" />
              Dominios
            </GovernedButton>
          )}
          {scope && (
            <GovernedButton
              actionId={TENANT_USERS_ACTION_IDS.OPEN_GOVERNANCE}
              className={RESPONSIVE_ACTION_BUTTON}
              size="sm"
              onClick={() => {
                setRetornoGobernanza(false);
                setModalGobernanza(true);
              }}
            >
              <Shield className="h-4 w-4 mr-2" />
              Gobernanza Tenant
            </GovernedButton>
          )}
          {scope && (
            <Button className={RESPONSIVE_ACTION_BUTTON} variant="outline" size="sm" onClick={() => setModalAuditoriaUsuarios(true)}>
              <History className="h-4 w-4 mr-2" />
              Auditoría
            </Button>
          )}
        </div>
      </div>
  );
}
