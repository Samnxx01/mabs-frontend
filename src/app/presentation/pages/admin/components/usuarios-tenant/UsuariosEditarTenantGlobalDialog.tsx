import { Building2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';

/** Sección de usuarios del tenant (UsuariosEditarTenantGlobalDialog); solo pinta con el ctx que le entrega `useUsuariosTenant`. */
export function UsuariosEditarTenantGlobalDialog({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { handleGuardarTG, editTGModal, setEditTGModal, editTGTarget, editTGForm, setEditTGForm, editTGSaving, tgSelects, tgSelectsLoading } = ctx;
  return (
      <Dialog open={editTGModal} onOpenChange={(v) => { if (!v) setEditTGModal(false); }}>
        <DialogContent className="sm:max-w-md bg-card text-card-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Editar Tenant Global
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Tenant: <span className="font-medium text-foreground">{String(editTGTarget?.razon_social ?? editTGTarget?.titulo ?? editTGTarget?.iud ?? '')}</span>
            </p>
            {tgSelectsLoading ? (
              <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
            ) : (
              <>
                {/* Tipo Tenant */}
                <div className="space-y-1">
                  <Label>Tipo Tenant *</Label>
                  <Select value={editTGForm.tipo_tenant} onValueChange={(v) => setEditTGForm(p => ({ ...p, tipo_tenant: v }))}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar tipo tenant" /></SelectTrigger>
                    <SelectContent>
                      {tgSelects.tiposTenant.map((t: any) => {
                        const id = resolveEntityPublicId(t);
                        return <SelectItem key={id} value={id}>{String(t?.label || t?.tipo_acceso_apis || t?.sigla || id)}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                {/* Rol Mabs */}
                <div className="space-y-1">
                  <Label>Rol Mabs *</Label>
                  <Select value={editTGForm.rolesMabs} onValueChange={(v) => setEditTGForm(p => ({ ...p, rolesMabs: v }))}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar rol" /></SelectTrigger>
                    <SelectContent>
                      {tgSelects.rolesMabs.map((r: any) => {
                        const id = resolveEntityPublicId(r);
                        return <SelectItem key={id} value={id}>{String(r?.label || r?.rol || id)}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                {/* Nivel Generación Tenant */}
                <div className="space-y-1">
                  <Label>Nivel Generación Tenant *</Label>
                  <Select value={editTGForm.nvlGeneracionTenant} onValueChange={(v) => setEditTGForm(p => ({ ...p, nvlGeneracionTenant: v }))}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar nivel" /></SelectTrigger>
                    <SelectContent>
                      {tgSelects.nivelesGlobales.map((n: any) => {
                        const id = resolveEntityPublicId(n);
                        return <SelectItem key={id} value={id}>{String(n?.label || n?.generation_tenant || id)}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                {/* APIs Dominios */}
                <div className="space-y-1">
                  <Label>APIs Dominios *</Label>
                  <Select value={editTGForm.apisDominios} onValueChange={(v) => setEditTGForm(p => ({ ...p, apisDominios: v }))}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar dominio" /></SelectTrigger>
                    <SelectContent>
                      {tgSelects.dominios.map((d: any) => {
                        const id = resolveEntityPublicId(d);
                        return <SelectItem key={id} value={id}>{String(d?.label || d?.dominio || id)}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </div>
                {/* Owner Type — texto libre (no tiene catálogo conocido) */}
                <div className="space-y-1">
                  <Label>Owner Type</Label>
                  <Input
                    value={editTGForm.ownerType}
                    onChange={(e) => setEditTGForm(p => ({ ...p, ownerType: e.target.value }))}
                    placeholder="ObjectId del owner type"
                  />
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditTGModal(false)} disabled={editTGSaving}>Cancelar</Button>
            <Button onClick={handleGuardarTG} disabled={editTGSaving}>
              {editTGSaving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Guardando...</> : 'Guardar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
  );
}
