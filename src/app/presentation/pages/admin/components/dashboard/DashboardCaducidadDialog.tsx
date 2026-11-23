import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarClock, Loader2 } from 'lucide-react';
import { adminEntityId } from '@/app/utils/adminEntityId';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardCaducidadDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardCaducidadDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { getUsuarioNombre, getUsuarioRol, guardarTipoCaducidad, aplicarCaducidadUsuarios, usuarios, caducidadOpen, setCaducidadOpen, caducidadLoading, caducidadSaving, tiposCaducidad, tipoCaducidadCodigo, setTipoCaducidadCodigo, caducidadForm, setCaducidadForm, caducidadUsuarios, setCaducidadUsuarios } = ctx;
  return (
      <Dialog open={caducidadOpen} onOpenChange={(open) => { if (!caducidadSaving) setCaducidadOpen(open); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><CalendarClock className="h-5 w-5" /> Parametrizar caducidad de contraseñas</DialogTitle>
            <DialogDescription>Crea tipos reutilizables y aplícalos a los usuarios visibles dentro de tu alcance. Cada cambio queda auditado.</DialogDescription>
          </DialogHeader>

          {caducidadLoading ? <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div> : (
            <div className="space-y-5">
              <div className="space-y-3 rounded-lg border p-4">
                <p className="font-medium">Nuevo tipo de caducidad</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input placeholder="Nombre (Trimestral)" value={caducidadForm.nombre} onChange={(e) => setCaducidadForm((p) => ({ ...p, nombre: e.target.value }))} />
                  <Input placeholder="Código" value={caducidadForm.codigo} onChange={(e) => setCaducidadForm((p) => ({ ...p, codigo: e.target.value }))} />
                  <Input type="number" min={1} max={3650} placeholder="Días" value={caducidadForm.duracionDias} onChange={(e) => setCaducidadForm((p) => ({ ...p, duracionDias: e.target.value }))} />
                </div>
                <Input placeholder="Descripción opcional" value={caducidadForm.descripcion} onChange={(e) => setCaducidadForm((p) => ({ ...p, descripcion: e.target.value }))} />
                <Button type="button" variant="secondary" onClick={() => void guardarTipoCaducidad()} disabled={caducidadSaving}>Guardar tipo</Button>
              </div>

              <div className="space-y-2">
                <Label>Tipo que se aplicará</Label>
                <Select value={tipoCaducidadCodigo || '__NONE__'} onValueChange={(value) => setTipoCaducidadCodigo(value === '__NONE__' ? '' : value)}>
                  <SelectTrigger><SelectValue placeholder="Selecciona un tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__NONE__">Sin caducidad (desactivar)</SelectItem>
                    {tiposCaducidad.map((tipo) => <SelectItem key={tipo.codigo} value={tipo.codigo}>{tipo.nombre} · {tipo.duracionDias} días</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between"><Label>Usuarios parametrizados</Label><Badge variant="secondary">{caducidadUsuarios.length} seleccionados</Badge></div>
                <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border p-2">
                  {usuarios.map((u) => {
                    const id = adminEntityId(u);
                    const checked = caducidadUsuarios.includes(id);
                    return <label key={id} className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-muted/60">
                      <input type="checkbox" className="h-4 w-4 accent-primary" checked={checked} onChange={(e) => setCaducidadUsuarios((prev) => e.target.checked ? [...prev, id] : prev.filter((value) => value !== id))} />
                      <span className="flex-1"><span className="block text-sm font-medium">{getUsuarioNombre(u)}</span><span className="block text-xs text-muted-foreground">{u.correo}</span></span>
                      <Badge variant="outline">{getUsuarioRol(u)}</Badge>
                    </label>;
                  })}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCaducidadOpen(false)} disabled={caducidadSaving}>Cancelar</Button>
            <Button onClick={() => void aplicarCaducidadUsuarios()} disabled={caducidadSaving || caducidadLoading}>
              {caducidadSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Aplicar y auditar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
