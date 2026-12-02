import Precarga from '@/app/presentation/components/common/Precarga';
import { useState } from 'react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ShieldCheck } from 'lucide-react';
import { getApi, putApi } from '@/app/services/admin/alcanceGeneracionesButtonService';

type Props = { modulo: 'referidos' | 'ventas'; onSaved: () => void | Promise<void> };
type Config = { roles: string[]; rolesDisponibles: string[] };
export default function AlcanceGeneracionesButton({ modulo, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const endpoint = '/api/comisiones-origen/alcance-generaciones/' + modulo;
  const abrir = async () => {
    setOpen(true); setConfig(null); setError('');
    try { const response = await getApi(endpoint); setConfig(response.data); }
    catch { setError('No se pudo cargar el alcance.'); }
  };
  const guardar = async () => {
    if (!config) return;
    setSaving(true); setError('');
    try {
      await putApi(endpoint, config);
      await onSaved(); setOpen(false);
    } catch { setError('No se pudo guardar el alcance.'); }
    finally { setSaving(false); }
  };
  return <>
    <GovernedButton actionId={'generations.' + modulo + '.scope.open'} type="button" variant="outline" size="sm" onClick={() => void abrir()} className="gap-2"><ShieldCheck className="h-4 w-4" />Alcance por roles</GovernedButton>
    <Dialog open={open} onOpenChange={value => { if (!saving) setOpen(value); }}>
      <DialogContent><DialogHeader><DialogTitle>Agregar generaciones: {modulo}</DialogTitle>
        <DialogDescription>Selecciona los roles autorizados en este modulo. Aplica a todas sus sesiones. DIOS raiz conserva el permiso.</DialogDescription></DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!config && !error ? <Precarga variante="seccion" mensaje="Cargando" /> : null}
        <div className="max-h-72 space-y-3 overflow-auto">{config?.rolesDisponibles.map(rol => <label key={rol} className="flex items-center gap-3">
          <Checkbox disabled={saving} checked={config.roles.includes(rol)} onCheckedChange={checked => setConfig({ ...config, roles: checked === true ? [...new Set([...config.roles, rol])] : config.roles.filter(value => value !== rol) })} />{rol}
        </label>)}</div>
        <DialogFooter><GovernedButton actionId={'generations.' + modulo + '.scope.cancel'} variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancelar</GovernedButton><GovernedButton actionId={'generations.' + modulo + '.scope.save'} disabled={saving || !config} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar alcance'}</GovernedButton></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
