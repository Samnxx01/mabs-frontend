import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, RefreshCw } from 'lucide-react';
import { GestionRutasUsuariosOrganigrama } from '@/app/presentation/pages/admin/components/GestionRutasUsuariosOrganigrama';
import { OrganigramaLegendaInfoButton } from '@/app/presentation/components/admin/usuarios-tenant/JerarquiaOrganigrama';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'isUserModalOpen' | 'setIsUserModalOpen' | 'usuariosJerarquiaMeta' | 'jerarquiaUsuariosRaw' | 'usuariosLoading' | 'usuarioSearch' | 'setUsuarioSearch' | 'editingUser' | 'setEditingUser' | 'userEditForm' | 'setUserEditForm' | 'userEditSaving' | 'cargarUsuariosJerarquia' | 'openEditUser' | 'handleSaveUser'>;

/** Sección de la pantalla Gestión de Rutas (UsuariosJerarquiaDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function UsuariosJerarquiaDialog({ isUserModalOpen, setIsUserModalOpen, usuariosJerarquiaMeta, jerarquiaUsuariosRaw, usuariosLoading, usuarioSearch, setUsuarioSearch, editingUser, setEditingUser, userEditForm, setUserEditForm, userEditSaving, cargarUsuariosJerarquia, openEditUser, handleSaveUser }: Props) {
  return (
    <Dialog open={isUserModalOpen} onOpenChange={setIsUserModalOpen}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex flex-wrap items-start justify-between gap-2 pr-8">
            <div className="min-w-0 flex-1">
              <DialogTitle>Gestión de Usuarios</DialogTitle>
              <DialogDescription>
                Organigrama de usuarios según tu sesión (JWT) y tenantJerarquiaCounter /
                tenantJerarquiaCountersGlobal.
              </DialogDescription>
            </div>
            <OrganigramaLegendaInfoButton label="Organigrama · orden" />
          </div>
        </DialogHeader>

        {usuariosJerarquiaMeta ? (
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              Alcance: {usuariosJerarquiaMeta.scope ?? 'sin sesión'}
              {usuariosJerarquiaMeta.vistaDios ? ' (DIOS)' : ''}
              {' · '}
              {usuariosJerarquiaMeta.total} usuario(s)
            </span>
            <p className="mt-1">{usuariosJerarquiaMeta.mensajeAlcance}</p>
          </div>
        ) : null}

        {editingUser ? (
          <div className="flex flex-col gap-4 py-2">
            <p className="text-sm text-muted-foreground">
              Editando: <span className="font-semibold text-foreground">{String(editingUser?.nombre || editingUser?.correo || editingUser?.email || '')}</span>
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <Label>Correo</Label>
                <Input
                  value={userEditForm.correo}
                  onChange={(e) => setUserEditForm((p) => ({ ...p, correo: e.target.value }))}
                  placeholder="nuevo@correo.com"
                />
              </div>
              <div>
                <Label>Rol</Label>
                <Input
                  value={userEditForm.rol}
                  onChange={(e) => setUserEditForm((p) => ({ ...p, rol: e.target.value }))}
                  placeholder="ADMIN_ROLE / USER_ROLE..."
                  disabled={userEditForm.rolBloqueado}
                  title={userEditForm.rolBloqueado ? 'No puedes cambiar tu propio rol.' : undefined}
                />
              </div>
              <div>
                <Label>Nueva contraseña <span className="text-muted-foreground text-xs">(dejar vacío para no cambiar)</span></Label>
                <Input
                  type="password"
                  value={userEditForm.password}
                  onChange={(e) => setUserEditForm((p) => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                />
              </div>
            </div>
            <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
              <Button variant="outline" onClick={() => setEditingUser(null)}>Cancelar</Button>
              <Button onClick={() => void handleSaveUser()} disabled={userEditSaving}>
                {userEditSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Guardar cambios
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="mb-3 flex gap-2">
              <Input
                placeholder="Buscar en el organigrama..."
                value={usuarioSearch}
                onChange={(e) => setUsuarioSearch(e.target.value)}
                className="flex-1"
              />
              <Button variant="outline" size="icon" onClick={() => void cargarUsuariosJerarquia(true)} disabled={usuariosLoading}>
                <RefreshCw className={`h-4 w-4 ${usuariosLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              <GestionRutasUsuariosOrganigrama
                jerarquia={jerarquiaUsuariosRaw}
                loading={usuariosLoading}
                busqueda={usuarioSearch}
                onEditUsuario={(u) => openEditUser(u)}
              />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
