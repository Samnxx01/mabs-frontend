import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarClock, Loader2, Mail } from 'lucide-react';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardEditarUsuarioDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardEditarUsuarioDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { closeEditUser, handleSaveUser, handleSendPasswordEmail, editingUser, userEditSaving, passwordEmailSending, userEditForm, setUserEditForm } = ctx;
  return (
      <Dialog open={!!editingUser} onOpenChange={(open) => { if (!open) closeEditUser(); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Gestion de Usuarios</DialogTitle>
            <DialogDescription>
              Editando: <span className="font-semibold text-foreground">{String(editingUser?.nombre || editingUser?.correo || editingUser?.email || '')}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <Label>Correo</Label>
              <Input value={userEditForm.correo} onChange={(e) => setUserEditForm((p) => ({ ...p, correo: e.target.value }))} placeholder="nuevo@correo.com" />
            </div>
            <div>
              <Label>Rol</Label>
              <Input value={userEditForm.rol} onChange={(e) => setUserEditForm((p) => ({ ...p, rol: e.target.value }))} placeholder="ADMIN_ROLE / USER_ROLE..." />
            </div>
            <div className="md:col-span-2 space-y-3 rounded-lg border p-4">
              <div>
                <p className="font-medium">Cambio de contraseña</p>
                <p className="text-xs text-muted-foreground">Elige entre enviar un enlace seguro o establecerla directamente.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center gap-2"
                onClick={() => void handleSendPasswordEmail()}
                disabled={passwordEmailSending}
              >
                {passwordEmailSending
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <Mail className="h-4 w-4" />}
                {passwordEmailSending ? 'Enviando enlace...' : 'Enviar enlace de cambio por correo'}
              </Button>
              <div className="relative py-1 text-center text-xs text-muted-foreground">
                <span className="relative z-10 bg-background px-2">o cambiar sin verificación</span>
                <span className="absolute inset-x-0 top-1/2 border-t" />
              </div>
              <div className="space-y-1.5">
                <Label>Nueva contraseña</Label>
                <Input type="password" value={userEditForm.password} onChange={(e) => setUserEditForm((p) => ({ ...p, password: e.target.value }))} placeholder="Déjala vacía para conservar la actual" />
                <p className="text-xs text-muted-foreground">El administrador puede guardarla directamente. Se notificar? el cambio por correo sin solicitar verificaci?n.</p>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3 rounded-lg border p-4">
              <div className="flex items-start gap-3">
                <CalendarClock className="mt-0.5 h-5 w-5 text-primary" />
                <div className="flex-1">
                  <Label htmlFor="password-cambio-programado">Vencimiento programado de contraseña</Label>
                  <p className="text-xs text-muted-foreground">Al cumplirse el plazo, el usuario deberá definir una nueva contraseña al iniciar sesión.</p>
                </div>
                <input
                  id="password-cambio-programado"
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-primary"
                  checked={userEditForm.passwordCambioProgramado}
                  onChange={(e) => setUserEditForm((p) => ({ ...p, passwordCambioProgramado: e.target.checked }))}
                />
              </div>
              {userEditForm.passwordCambioProgramado && (
                <div className="space-y-1.5">
                  <Label htmlFor="password-cambio-dias">Plazo para cambiarla (días)</Label>
                  <Input
                    id="password-cambio-dias"
                    type="number"
                    min={1}
                    max={3650}
                    value={userEditForm.passwordCambioDias}
                    onChange={(e) => setUserEditForm((p) => ({ ...p, passwordCambioDias: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Ejemplos: 30 días, 90 días o 365 días.</p>
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="flex gap-2 pt-2">
            <Button variant="outline" onClick={closeEditUser}>Cancelar</Button>
            <Button onClick={() => void handleSaveUser()} disabled={userEditSaving}>
              {userEditSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
