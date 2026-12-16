import React from 'react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAMPOS, useEnlaceVentaParametrizacion } from '@/app/hooks/perfil/useEnlaceVentaParametrizacion';

export default function EnlaceVentaParametrizacionModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }): React.ReactElement {
  const { form, catalogos, loading, saving, error, invalido, guardar, cambiarCampo, cambiarMetodos, alternarMetodo, alternarRol, recargar } = useEnlaceVentaParametrizacion(open, onOpenChange);
  return <Dialog open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }}>
    <DialogContent className="w-[calc(100%-2rem)] sm:max-w-4xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Parametrizar enlace de ventas</DialogTitle><DialogDescription>Selecciona las condiciones de los nuevos enlaces del tenant activo. La vigencia se aplica al enlace y las selecciones se guardan en su atribución.</DialogDescription></DialogHeader>
      {loading ? <Precarga variante="seccion" mensaje="Cargando parametrización" /> : error ? <p role="alert" className="text-destructive">{error}</p> : catalogos && <div className="grid gap-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAMPOS.map(({ key, catalogo, label, required }) => {
          if (key === 'metodoPago') return <fieldset key={key} className="space-y-2 min-w-0" disabled={saving}>
            <legend className="text-sm font-medium">Métodos de pago (opcional)</legend>
            <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-3">
              {catalogos.metodosPago.map(item => <label key={item.valor} className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={form.metodosPago.includes(item.valor)} onCheckedChange={checked => alternarMetodo(item.valor, checked === true)} aria-label={item.nombre} />
                <span className="min-w-0 break-words">{item.nombre}</span>
              </label>)}
              {form.metodosPago.filter(codigo => !catalogos.metodosPago.some(item => item.valor === codigo)).map(codigo =>
                <label key={codigo} className="flex items-start gap-2 text-sm text-destructive">
                  <Checkbox checked onCheckedChange={() => alternarMetodo(codigo, false)} aria-label={'Quitar ' + codigo} />
                  <span>{codigo} - no disponible</span>
                </label>)}
              {!catalogos.metodosPago.length && <p className="text-xs text-muted-foreground">No hay opciones activas para este tenant.</p>}
            </div>
            <p className="text-xs text-muted-foreground">Selecciona varios o continúa sin seleccionar ninguno.</p>
            {form.metodosPago.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => cambiarMetodos([])}>Limpiar selección</Button>}
          </fieldset>;
          const opciones = catalogos[catalogo], valido = !form[key] || opciones.some((item) => item.valor === form[key]);
          return <div key={key} className="space-y-2"><Label htmlFor={'enlace-' + key}>{label}{required ? ' *' : ''}</Label>
            <Select value={form[key] || '__vacio__'} onValueChange={value => cambiarCampo(key, value)} disabled={saving}>
              <SelectTrigger id={'enlace-' + key}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="__vacio__">{required ? 'Seleccionar ' + label.toLowerCase() : 'Sin ' + label.toLowerCase()}</SelectItem>
                {!valido && <SelectItem value={form[key]} disabled>Selección no disponible</SelectItem>}
                {opciones.map((item) => <SelectItem key={item.valor} value={item.valor}>{item.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
            {!opciones.length && <p className="text-xs text-muted-foreground">No hay opciones activas para este tenant.</p>}
            {!valido && <p className="text-xs text-destructive">Actualiza esta selección antes de guardar.</p>}
          </div>;
        })}
        <fieldset className="space-y-2 sm:col-span-2 lg:col-span-3" disabled={saving}>
          <legend className="text-sm font-medium">Roles corporativos asociados</legend>
          <p className="text-xs text-muted-foreground">Los roles seleccionados usan estas condiciones al generar enlaces. Sus permisos se administran por separado.</p>
          <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-3">
            {catalogos.rolesCorporativos.map(item => <label key={item.valor} className="flex items-start gap-2 text-sm cursor-pointer">
              <Checkbox checked={form.rolesCorporativosIds.includes(item.valor)} onCheckedChange={checked => alternarRol(item.valor, checked === true)} aria-label={'Asociar ' + item.nombre} />
              <span>{item.nombre}</span>
            </label>)}
            {form.rolesCorporativosIds.filter(id => !catalogos.rolesCorporativos.some(item => item.valor === id)).map(id =>
              <label key={id} className="flex items-start gap-2 text-sm text-destructive">
                <Checkbox checked onCheckedChange={() => alternarRol(id, false)} aria-label={'Quitar rol ' + id} />
                <span>Rol no disponible</span>
              </label>)}
            {!catalogos.rolesCorporativos.length && <p className="text-xs text-muted-foreground">No hay roles corporativos activos.</p>}
          </div>
        </fieldset>
      </div>}
      <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={loading || saving} onClick={recargar}>Recargar</Button><Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={loading || saving || !!error || invalido} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar parametrización'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
