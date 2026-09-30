import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/app/services/api';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const ENDPOINT = '/api/registro/admin/usuarios/cierre-sesion/parametrizacion';
type Rol = { id: string; rol: string; label: string };
type Alcance = { tipo: 'TENANT_SUPER_ADMIN' | 'TENANT_GLOBAL' | 'TENANT_CORPORATIVO'; tenantId: string; label: string };
type Politica = { codigo: string; tipo: Alcance['tipo']; tenantId: string; roles: string[]; activo: boolean };
type Data = { referencia: string; alcance: 'GLOBAL' | 'TENANT_ACTUAL'; roles: Rol[]; alcances: Alcance[]; politicas: Politica[] };
type Props = { open: boolean; onOpenChange: (open: boolean) => void };
const key = (scope: Pick<Alcance, 'tipo' | 'tenantId'>): string => scope.tipo + ':' + scope.tenantId;

export default function ParametrizacionCierreSesionDialog({ open, onOpenChange }: Props): React.ReactElement {
  const [data, setData] = useState<Data | null>(null);
  const [selectedScope, setSelectedScope] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [activo, setActivo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const cargar = async (preferred = ''): Promise<void> => {
    setLoading(true);
    try {
      const response = await apiFetch(ENDPOINT);
      const next = response?.parametrizacion as Data | undefined;
      if (!next) throw new Error(response?.msg || 'Respuesta de parametrizacion invalida.');
      setData(next);
      const keys = next.alcances.map(key);
      setSelectedScope(keys.includes(preferred) ? preferred : (keys[0] || ''));
    } catch (error: any) {
      setData(null);
      toast.error(error?.message || 'No fue posible cargar la parametrizacion de sesiones.');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (open) void cargar();
    else {
      setData(null); setSelectedScope(''); setSelectedRoles([]); setActivo(true);
    }
  }, [open]);

  const alcance = useMemo(() => data?.alcances.find((row) => key(row) === selectedScope) || null, [data, selectedScope]);
  useEffect(() => {
    if (!data || !alcance) return;
    const politica = data.politicas.find((row) => key(row) === selectedScope);
    setSelectedRoles(politica?.roles || []);
    setActivo(politica?.activo !== false);
  }, [data, alcance, selectedScope]);

  const toggleRol = (rol: string, checked: boolean): void => setSelectedRoles((current) => checked
    ? [...new Set([...current, rol])]
    : current.filter((item) => item !== rol));

  const guardar = async (): Promise<void> => {
    if (!alcance) return;
    setSaving(true);
    try {
      const response = await apiFetch(ENDPOINT, { method: 'PUT', body: {
        scopeTipo: alcance.tipo, tenantId: alcance.tenantId, roles: selectedRoles, activo,
      } });
      if (response?.ok === false) throw new Error(response?.msg || 'No fue posible guardar la politica.');
      toast.success(response?.msg || 'Parametrizacion guardada.');
      await cargar(selectedScope);
    } catch (error: any) {
      toast.error(error?.message || 'No fue posible guardar la parametrizacion.');
    } finally { setSaving(false); }
  };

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
          <div className='flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground'>
            <Loader2 className='h-4 w-4 animate-spin' /> Cargando parametrizacion...
          </div>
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
              <Checkbox checked={activo} onCheckedChange={(value) => setActivo(value === true)} />
              <span>
                <span className='block text-sm font-medium'>Politica activa</span>
                <span className='block text-xs text-muted-foreground'>Al desactivarla, ningun rol recibe este permiso desde esta politica.</span>
              </span>
            </label>
            <div className='space-y-2'>
              <div className='flex items-center justify-between gap-3'>
                <Label>Roles autorizados</Label>
                <div className='flex gap-1'>
                  <Button type='button' size='sm' variant='ghost' onClick={() => setSelectedRoles(data.roles.map((row) => row.rol))}>Todos</Button>
                  <Button type='button' size='sm' variant='ghost' onClick={() => setSelectedRoles([])}>Limpiar</Button>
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
