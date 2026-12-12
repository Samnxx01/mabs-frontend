import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAMPOS, useEnlaceVentaParametrizacion } from './hooks/useEnlaceVentaParametrizacion';
export default function EnlaceVentaParametrizacionModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }): React.ReactElement {
  const { form, catalogos, loading, saving, error, invalido, cambiar, recargar, guardar } = useEnlaceVentaParametrizacion(open, onOpenChange);
  return <Dialog open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }}>
    <DialogContent className="w-[calc(100%-2rem)] sm:max-w-4xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Parametrizar enlace de ventas</DialogTitle><DialogDescription>Selecciona las condiciones de los nuevos enlaces del tenant activo. La vigencia se aplica al enlace y las selecciones se guardan en su atribución.</DialogDescription></DialogHeader>
      {loading ? <Precarga variante="seccion" mensaje="Cargando parametrización" /> : error ? <p role="alert" className="text-destructive">{error}</p> : catalogos && <div className="grid gap-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAMPOS.map(({ key, catalogo, label, required }) => {
          const opciones = catalogos[catalogo], valido = !form[key] || opciones.some((item) => item.valor === form[key]);
          return <div key={key} className="space-y-2"><Label htmlFor={'enlace-' + key}>{label}{required ? ' *' : ''}</Label>
            <Select value={form[key] || '__vacio__'} onValueChange={(value) => cambiar(key, value === '__vacio__' ? '' : value)} disabled={saving}>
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
      </div>}
      <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={loading || saving} onClick={recargar}>Recargar</Button><Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={loading || saving || !!error || invalido} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar parametrización'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
