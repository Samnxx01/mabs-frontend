import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { claveAlcance as key, useParametrizacionCierreSesion } from '../hooks/useParametrizacionCierreSesion';

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export default function ParametrizacionCierreSesionDialog({ open, onOpenChange }: Props): React.ReactElement {
  const {
    data, alcance, selectedScope, setSelectedScope, selectedRoles, seleccionarRoles, toggleRol,
    activo, cambiarActivo, loading, saving, guardar,
  } = useParametrizacionCierreSesion(open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <ShieldCheck className='h-5 w-5 text-primary' />
            Parametrizar cierre de sesiones
          </DialogTitle>
          <DialogDescription>Define por rol y tenant quien puede cerrar sesiones dentro de su rama.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <Precarga variante="seccion" mensaje="Cargando parametrizacion" />
        ) : data ? (
          <div className='space-y-5'>
            <div className='space-y-2'>
              <Label>Tenant donde aplica</Label>
              <Select value={selectedScope} onValueChange={setSelectedScope}>
                <SelectTrigger><SelectValue placeholder='Selecciona un tenant' /></SelectTrigger>
                <SelectContent>
                  {data.alcances.map((row) => <SelectItem key={key(row)} value={key(row)}>{row.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className='text-xs text-muted-foreground'>
                {data.alcance === 'GLOBAL'
                  ? 'DIOS raiz: puedes parametrizar cualquier tenant visible desde la raiz.'
                  : 'Governance: solo puedes parametrizar el tenant de tu sesion actual.'}
              </p>
            </div>
            <label className='flex cursor-pointer items-start gap-3 rounded-md border p-3'>
              <Checkbox checked={activo} onCheckedChange={(value) => cambiarActivo(value === true)} />
              <span>
                <span className='block text-sm font-medium'>Politica activa</span>
                <span className='block text-xs text-muted-foreground'>Al desactivarla, ningun rol recibe este permiso desde esta politica.</span>
              </span>
            </label>
            <div className='space-y-2'>
              <div className='flex items-center justify-between gap-3'>
                <Label>Roles autorizados</Label>
                <div className='flex gap-1'>
                  <Button type='button' size='sm' variant='ghost' onClick={() => seleccionarRoles(data.roles.map((row) => row.rol))}>Todos</Button>
                  <Button type='button' size='sm' variant='ghost' onClick={() => seleccionarRoles([])}>Limpiar</Button>
                </div>
              </div>
              <ScrollArea className='h-56 rounded-md border p-3'>
                <div className='grid gap-2 sm:grid-cols-2'>
                  {data.roles.map((row) => (
                    <label key={row.id} className='flex cursor-pointer items-center gap-2 rounded-md border border-transparent p-2 text-sm hover:border-border hover:bg-muted/40'>
                      <Checkbox checked={selectedRoles.includes(row.rol)} onCheckedChange={(value) => toggleRol(row.rol, value === true)} />
                      <span>{row.label}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        ) : <p className='py-8 text-center text-sm text-muted-foreground'>No fue posible cargar la parametrizacion.</p>}
        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button type='button' onClick={() => void guardar()}
            disabled={!data || !alcance || saving || (activo && selectedRoles.length === 0)}>
            {saving && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
            Guardar politica
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
