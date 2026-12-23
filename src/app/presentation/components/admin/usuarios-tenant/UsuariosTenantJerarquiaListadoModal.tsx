import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Circle, Globe, Loader2, RefreshCw, Search, Shield, Users } from 'lucide-react';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { type NivelJerarquiaTenant, type UsuarioJerarquiaNivelRow } from '@/app/presentation/utils/jerarquiaUsuariosFlatten';
import { type FilaEnArbol } from '@/app/services/gobernanza/usuariosArbolPrincipal';
import { useUsuariosTenantJerarquiaListadoModal } from './hooks/useUsuariosTenantJerarquiaListadoModal';
import { usuarioActivo, UsuariosTenantJerarquiaListadoModalProps } from './hooks/usuariosTenantJerarquiaListadoModalTipos';

const NIVEL_META: Record<
  NivelJerarquiaTenant,
  { label: string; short: string; icon: React.ReactNode; badgeClass: string }
> = {
  SA: {
    label: 'Super Admin (SA)',
    short: 'SA',
    icon: <Shield className="h-4 w-4" />,
    badgeClass: 'border-primary/40 bg-primary/10 text-foreground',
  },
  TG: {
    label: 'Tenant global (TG)',
    short: 'TG',
    icon: <Globe className="h-4 w-4" />,
    badgeClass: 'border-accent/60 bg-accent/30 text-foreground',
  },
  TC: {
    label: 'Tenant corporativo (TC)',
    short: 'TC',
    icon: <Building2 className="h-4 w-4" />,
    badgeClass: 'border-button/50 bg-button/20 text-foreground',
  },
};


function ListaUsuarios({
  rows,
  loading,
  onlineUserIds,
  onEditUsuario,
}: {
  rows: FilaEnArbol<UsuarioJerarquiaNivelRow>[];
  loading: boolean;
  onlineUserIds: ReadonlySet<string>;
  onEditUsuario?: (u: UsuarioJerarquiaNivelRow) => void;
}): React.ReactElement {
  if (loading) {
    return (
      <Precarga variante="seccion" mensaje="Cargando usuarios" />
    );
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
        No hay usuarios que coincidan con los filtros en este nivel.
      </p>
    );
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {rows.map((u) => {
        const activo = usuarioActivo(u.estado);
        const online = onlineUserIds.has(String(u.iud).trim().toLowerCase())
          || onlineUserIds.has(String(u.correo).trim().toLowerCase());
        const nivelMeta = NIVEL_META[u.nivel];
        return (
          <div
            key={u.iud}
            className="flex flex-wrap items-center justify-between gap-2 bg-background px-4 py-3 text-sm hover:bg-muted/20"
            // Sangría por nivel del árbol (tope para que no se salga de la ventana).
            style={{ paddingLeft: `${1 + Math.min(u.profundidad, 6) * 1.5}rem` }}
            data-profundidad={u.profundidad}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{u.correo || u.nombre}</p>
              {u.nombre !== '-' && u.correo ? (
                <p className="truncate text-xs text-muted-foreground">{u.nombre}</p>
              ) : null}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {online ? (
                  <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300">
                    <Circle className="h-2 w-2 fill-current" />
                    En línea
                  </Badge>
                ) : null}
                {u.usuarioPrincipalRol ? (
                  <Badge variant="default" className="text-[10px]">
                    Principal{u.hijosDirectos > 0 ? ` · ${u.hijosDirectos}` : ''}
                  </Badge>
                ) : u.profundidad > 0 ? (
                  <Badge variant="outline" className="text-[10px]">Depende del principal</Badge>
                ) : null}
                <Badge variant="secondary" className="text-[10px]">
                  {u.rolGlobal?.nombre ?? u.rol}
                </Badge>
                <Badge variant="outline" className={`text-[10px] ${nivelMeta.badgeClass}`}>
                  {nivelMeta.short}
                </Badge>
                <Badge
                  variant={activo ? 'default' : 'outline'}
                  className="text-[10px]"
                >
                  {activo ? 'Activo' : 'Inactivo'}
                </Badge>
                {u.corporativoAsociado?.label ? (
                  <Badge variant="outline" className="gap-0.5 text-[10px]">
                    <Building2 className="h-3 w-3 shrink-0" />
                    {u.corporativoAsociado.label}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 truncate text-[11px] text-muted-foreground" title={u.contexto}>
                {u.contexto}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <AuditoriaCrudButton
                entidad="USUARIO_TENANT"
                entidadId={u.iud}
                titulo={`Auditoría · ${u.correo || u.nombre}`}
                recursoEnVivo="usuarios-tenant"
              />
              {onEditUsuario ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => onEditUsuario(u)}
                >
                  Editar
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}



export function UsuariosTenantJerarquiaListadoModal(props: UsuariosTenantJerarquiaListadoModalProps): React.ReactElement {
  const { open, onClose, onEditUsuario } = props;
  const {
    onlineUserIds,
    cargar,
    todos,
    badgeSa,
    badgeTg,
    badgeTc,
    badgeTotal,
    onlineVisibleCount,
    filtradosSa,
    filtradosTg,
    filtradosTc,
    filtradosTodos,
    listasPorTab,
    loading,
    busqueda,
    setBusqueda,
    estado, setEstado,
    tab,
    setTab,
    mensajeAlcance,
    scope,
    resumenCounters,
    jerarquiaEvaluacion,
  } = useUsuariosTenantJerarquiaListadoModal(props);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex max-h-[92vh] w-[min(96vw,52rem)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 pb-4 pt-6">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            Usuarios Tenant SA, TG y TC
          </DialogTitle>
          <p className="text-left text-xs font-normal leading-relaxed text-muted-foreground">
            {mensajeAlcance || 'Listado según el organigrama visible en tu sesión.'}
            {scope ? (
              <>
                {' '}
                Alcance: <strong>{scope}</strong>.
              </>
            ) : null}
            {resumenCounters?.entidadesEnCounters &&
            resumenCounters.entidadesEnCounters.total !== todos.length ? (
              <>
                {' '}
                En counters hay {resumenCounters.entidadesEnCounters.total} emisión(es) SA/TG/TC; listados{' '}
                {todos.length} usuario(s) (RegisUsu + roles + tenantSuperAdmin + counters, scope JWT).
              </>
            ) : jerarquiaEvaluacion ? (
              <>
                {' '}
                Evaluación: RegisUsu + roles + tenantSuperAdmin + tenantjerarquiacounters (scope JWT).
              </>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="outline" className={NIVEL_META.SA.badgeClass}>
              SA · {badgeSa}
            </Badge>
            <Badge variant="outline" className={NIVEL_META.TG.badgeClass}>
              TG · {badgeTg}
            </Badge>
            <Badge variant="outline" className={NIVEL_META.TC.badgeClass}>
              TC · {badgeTc}
            </Badge>
            <Badge variant="secondary">Total · {badgeTotal}</Badge>
            <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Circle className="h-2 w-2 fill-current" />
              En línea · {onlineVisibleCount}
            </Badge>
          </div>
        </DialogHeader>

        <div className="shrink-0 border-b border-border px-6 py-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, correo, rol o contexto…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="h-9 pl-9"
              />
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => void cargar()} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>
          <div role="group" aria-label="Estado del usuario" className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium">Estado</span>
            <div className="grid flex-1 grid-cols-3 gap-1">
              {(['todos', 'activos', 'inactivos'] as const).map(valor => (
                <Button key={valor} type="button" size="sm" className="h-8 px-1 text-xs"
                  variant={estado === valor ? 'default' : 'outline'}
                  aria-pressed={estado === valor} onClick={() => setEstado(valor)}>
                  {{ todos: 'Todos', activos: 'Activos', inactivos: 'Inactivos' }[valor]}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="mx-6 mt-3 grid h-auto w-auto shrink-0 grid-cols-2 gap-1 sm:grid-cols-4">
            <TabsTrigger value="todos" className="text-xs">
              Todos ({filtradosTodos.length})
            </TabsTrigger>
            <TabsTrigger value="SA" className="gap-1 text-xs">
              {NIVEL_META.SA.icon}
              SA ({filtradosSa.length})
            </TabsTrigger>
            <TabsTrigger value="TG" className="gap-1 text-xs">
              {NIVEL_META.TG.icon}
              TG ({filtradosTg.length})
            </TabsTrigger>
            <TabsTrigger value="TC" className="gap-1 text-xs">
              {NIVEL_META.TC.icon}
              TC ({filtradosTc.length})
            </TabsTrigger>
          </TabsList>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3">
            {(['todos', 'SA', 'TG', 'TC'] as const).map((key) => (
              <TabsContent key={key} value={key} className="mt-0 focus-visible:outline-none">
                <ListaUsuarios
                  rows={listasPorTab[key]}
                  loading={loading && todos.length === 0}
                  onlineUserIds={onlineUserIds}
                  onEditUsuario={onEditUsuario}
                />
              </TabsContent>
            ))}
          </div>
        </Tabs>

        <div className="flex shrink-0 justify-end border-t border-border px-6 py-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

}

export default UsuariosTenantJerarquiaListadoModal;
