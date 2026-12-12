import Precarga from '@/app/presentation/components/common/Precarga';
import { Building2, Loader2, Save, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useParametrizarEliminacion, clave } from './hooks/useParametrizarEliminacion';

const nombresTipo = { SUPER_ADMIN: 'Super Admin', TENANT_GLOBAL: 'Tenant Global', CORPORATIVO: 'Corporativo' };
const fuentes = { roles: 'Roles MABS', rolesGlobales: 'Roles globales', rolesCorporativos: 'Roles corporativos' };

export default function ParametrizarEliminacionDialog({ open, onOpenChange, onChanged }: {
  open: boolean; onOpenChange: (open: boolean) => void; onChanged: () => void;
}) {
  const {
    tenants,
    tenantKey,
    setTenantKey,
    roles,
    seleccionados,
    cargando,
    cargandoRoles,
    guardando,
    error,
    tenant,
    cambios,
    guardar,
    marcarRol,
    totalSeleccionados,
  } = useParametrizarEliminacion({ open, onChanged });

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!guardando) onOpenChange(value); }}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Parametrizar eliminación</DialogTitle>
          <DialogDescription>Selecciona un tenant y define qué roles tienen habilitada la acción de eliminación.</DialogDescription>
        </DialogHeader>
        <div className="rounded-xl border border-primary/15 bg-primary/5 p-3 text-sm text-muted-foreground">
          Solo DIOS de un tenant raíz con <code>codigoPadre: null</code> puede guardar. La acción DELETE sigue sujeta al alcance, las políticas y los permisos habilitados del tenant.
        </div>
        <div className="space-y-2">
          <Label htmlFor="tenant-eliminacion">Tenant</Label>
          <Select value={tenantKey} onValueChange={setTenantKey} disabled={cargando || guardando}>
            <SelectTrigger id="tenant-eliminacion" className="h-auto min-h-10 text-left"><SelectValue placeholder={cargando ? <Precarga variante="linea" mensaje="Consultando tenants" /> : 'Selecciona un tenant'} /></SelectTrigger>
            <SelectContent>
              {tenants.map((item) => <SelectItem key={`${item.tipo}:${item.id}`} value={`${item.tipo}:${item.id}`}>{item.nombre} · {nombresTipo[item.tipo]}{item.codigo && item.codigo !== item.nombre ? ` · ${item.codigo}` : ''}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {(cargando || cargandoRoles) ? <Precarga variante="seccion" mensaje="Cargando" /> : tenant && !error ? (
          <div className="overflow-hidden rounded-xl border">
            <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-3"><Building2 className="h-4 w-4 text-primary" /><span className="font-medium">Roles de {tenant.nombre}</span><span className="ml-auto text-xs text-muted-foreground">{totalSeleccionados} de {roles.length}</span></div>
            {roles.length ? <div className="max-h-72 divide-y overflow-y-auto">
              {roles.map((rol) => <label key={clave(rol)} className={`flex items-center gap-3 px-4 py-3 ${rol.bloqueado ? 'opacity-60' : 'cursor-pointer hover:bg-primary/5'}`}>
                <Checkbox checked={seleccionados.has(clave(rol))} disabled={guardando || rol.bloqueado} aria-label={`Permitir eliminación para ${rol.nombre}`} onCheckedChange={(checked) => marcarRol(rol, checked === true)} />
                <span className="min-w-0"><span className="block break-words text-sm font-medium">{rol.nombre}</span><span className="block text-xs text-muted-foreground">{fuentes[rol.fuente]}{rol.bloqueado ? ' · Administración de DIOS protegida' : ''}</span></span>
              </label>)}
            </div> : <p className="px-4 py-8 text-center text-sm text-muted-foreground">Este tenant no tiene roles activos asociados.</p>}
          </div>
        ) : !error && !cargando && <p className="py-6 text-center text-sm text-muted-foreground">Selecciona un tenant para desplegar sus roles.</p>}
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={guardando} onClick={() => onOpenChange(false)}>Volver</Button>
          <Button disabled={!tenant || !cambios || cargando || cargandoRoles || guardando || Boolean(error)} onClick={() => void guardar()}>
            {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Guardar permisos
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
