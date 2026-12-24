import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PedidosPagination from '@/app/presentation/pages/admin/components/PedidosPagination';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarClock, Circle, Edit, Loader2, LogOut, Mail, RefreshCw, ShieldAlert, Trash2, Users } from 'lucide-react';
import { adminEntityId, adminEntityIdForPath, sameAdminEntityId } from '@/app/utils/adminEntityId';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { GovernedButton, USER_MANAGEMENT_ACTION_IDS } from '@/app/presentation/actions';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Modal de gestión de usuarios del Dashboard, anclado arriba y paginado; solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardUsuariosCard({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { soloConsulta, tituloSoloConsulta, onlineUserKeys, getUsuarioNombre, getUsuarioRol, getUsuarioPerfil, getUltimaConexion, loadUsuarios, filteredUsuarios, paginaUsuarios, usuariosPorPagina, setUsuariosPagina, cambiarUsuariosPorPagina, buscarUsuarios, usuariosModalOpen, setUsuariosModalOpen, usuariosOnlineCount, openEditUser, openEmailHistory, abrirCaducidadPassword, usuariosLoading, usuarioSearch, deletingUserId, setDeleteCandidate, setSessionCloseCandidate, closingSessionUserId, setParametrizacionCierreOpen, setPerfilesOpen, capacidadCerrarSesiones, capacidadParametrizarCierreSesiones, user } = ctx;
  return (
      <Dialog open={usuariosModalOpen} onOpenChange={setUsuariosModalOpen}>
        <DialogContent className="top-2 max-w-[min(96vw,80rem)] translate-y-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 sm:max-w-[min(96vw,80rem)]">
        <DialogHeader className="text-left">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <DialogTitle>Gestion de Usuarios</DialogTitle>
              <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <Circle className="h-2 w-2 fill-current" />
                En línea · {usuariosOnlineCount}
              </Badge>
            </div>
            <div className='flex flex-wrap items-center gap-2'>
              <GovernedButton
                actionId={USER_MANAGEMENT_ACTION_IDS.MANAGE_SESSION_CLOSURE_POLICY}
                allowedActionIds={capacidadParametrizarCierreSesiones.permitido
                  ? [USER_MANAGEMENT_ACTION_IDS.MANAGE_SESSION_CLOSURE_POLICY]
                  : []}
                type='button'
                size='sm'
                variant='outline'
                className='gap-2'
                onClick={() => setParametrizacionCierreOpen(true)}
                disabled={soloConsulta}
                title={tituloSoloConsulta}
              >
                <ShieldAlert className='h-4 w-4' />
                Parametrizar cierre
              </GovernedButton>
              <Button type='button' size='sm' variant='outline' className='gap-2' onClick={() => void abrirCaducidadPassword()} disabled={soloConsulta} title={tituloSoloConsulta}>
                <CalendarClock className='h-4 w-4' />
                Parametrizar caducidad
              </Button>
                <Button type='button' size='sm' variant='outline' className='gap-2' onClick={() => setPerfilesOpen(true)}>
                  <Users className='h-4 w-4' />
                  Parametrizar perfiles
                </Button>
            </div>
          </div>
          <DialogDescription>Busca y edita cualquier usuario del sistema.</DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="Buscar por nombre, correo o rol..."
              value={usuarioSearch}
              onChange={(e) => buscarUsuarios(e.target.value)}
              className="flex-1"
            />
            <Button variant="outline" size="icon" className="w-full shrink-0 sm:w-10" onClick={() => void loadUsuarios()} disabled={usuariosLoading}>
              {usuariosLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>
          <div className="max-h-[min(50dvh,36rem)] w-full overflow-auto overscroll-contain rounded-md border border-border/60 [scrollbar-gutter:stable]">
            <Table className="min-w-[880px]">
              <TableHeader className="sticky top-0 z-10 bg-card [&_tr]:bg-card">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Última conexión</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginaUsuarios.visibles.map((u, i) => {
                  const uid = adminEntityId(u) || `usuario-${paginaUsuarios.desde + i}`;
                  const online = onlineUserKeys.has(uid.trim().toLowerCase())
                    || onlineUserKeys.has(String(u?.correo || u?.email || '').trim().toLowerCase());
                  return (
                    <TableRow key={uid}>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="font-medium">{getUsuarioNombre(u)}</p>
                          <p className="text-xs text-muted-foreground">{getUsuarioPerfil(u)}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{String(u?.correo || u?.email || '-')}</TableCell>
                      <TableCell><Badge variant="outline">{getUsuarioRol(u)}</Badge></TableCell>
                      <TableCell>
                        <Badge variant={u?.estado !== false ? 'outline' : 'secondary'}>
                          {u?.estado !== false ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {online ? (
                          <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            <Circle className="h-2 w-2 fill-current" />
                            En línea
                          </Badge>
                        ) : (
                          <span
                            className="text-xs text-muted-foreground whitespace-nowrap"
                            title="Fecha y hora de la última conexión"
                          >
                            {getUltimaConexion(u)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex min-w-max items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEditUser(u)} title="Editar usuario">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => void openEmailHistory(u)} title="Historial de cambios de correo">
                            <Mail className="h-4 w-4" />
                          </Button>
                          <AuditoriaCrudButton entidad="USUARIO_TENANT" entidadId={adminEntityId(u) ? adminEntityIdForPath(adminEntityId(u)) : undefined} titulo={`Auditoría de ${getUsuarioNombre(u)}`} />
                          {capacidadCerrarSesiones.permitido ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1.5 border border-amber-500/40 text-amber-700 hover:bg-amber-500/10 hover:text-amber-800 disabled:border-muted-foreground/20"
                            onClick={() => setSessionCloseCandidate(u)}
                            disabled={!online || closingSessionUserId === uid || sameAdminEntityId(user, uid)}
                            title={sameAdminEntityId(user, uid)
                              ? 'No puedes cerrar tu propia sesión'
                              : online ? 'Cerrar todas las sesiones del usuario' : 'El usuario no está en línea'}
                          >
                            {closingSessionUserId === uid
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <LogOut className="h-4 w-4" />}
                            <span className="hidden xl:inline">
                              {closingSessionUserId === uid ? 'Cerrando' : 'Cerrar sesión'}
                            </span>
                          </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleteCandidate(u)}
                            disabled={deletingUserId === uid || sameAdminEntityId(user, uid)}
                            title={sameAdminEntityId(user, uid) ? 'No puedes eliminar tu propio usuario' : 'Eliminar usuario definitivamente'}
                          >
                            {deletingUserId === uid
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!usuariosLoading && filteredUsuarios.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                      Sin usuarios cargados
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <PedidosPagination
            pagina={paginaUsuarios.paginaActual}
            tamanoPagina={usuariosPorPagina}
            total={filteredUsuarios.length}
            filas={paginaUsuarios.visibles.length}
            cargando={usuariosLoading}
            onPaginaChange={setUsuariosPagina}
            onTamanoChange={cambiarUsuariosPorPagina}
            etiqueta="usuarios"
          />
        </div>
        </DialogContent>
      </Dialog>
  );
}
