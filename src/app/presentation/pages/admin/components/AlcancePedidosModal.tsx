import Precarga from '@/app/presentation/components/common/Precarga';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useAlcancePedidos } from '@/app/presentation/pages/admin/hooks/useAlcancePedidos';

type Props = { open: boolean; onClose: () => void; onSaved: () => void };
export default function AlcancePedidosModal({ open, onClose, onSaved }: Props) {
  const { tenants, seleccionados, setSeleccionados, setDirty, loading, errorCarga, saving, guardar } = useAlcancePedidos({ open, onClose, onSaved });
  return <Dialog open={open} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>Dar alcance SA / TG</DialogTitle>
        <DialogDescription>Selecciona los tenants SA y TG de tu jerarquía que pueden visualizar tus pedidos aprobados y procesos de compra. Comparte solo lectura; sin selección adicional, permanece el alcance propio.</DialogDescription>
      </DialogHeader>
      <div className="max-h-72 overflow-y-auto space-y-3">
        {loading ? <Precarga variante="seccion" mensaje="Cargando tenants" /> : errorCarga ? <p>No se pudo cargar el alcance. Cierra y vuelve a abrir.</p> : tenants.map((tenant) => <label key={tenant.tenantId} className="flex items-center gap-3">
          <Checkbox disabled={saving || tenant.esActual} checked={tenant.esActual || seleccionados.includes(tenant.tenantId)} onCheckedChange={(checked) => { setDirty(true); setSeleccionados((prev) => checked === true ? [...new Set([...prev, tenant.tenantId])] : prev.filter((id) => id !== tenant.tenantId)); }} />
          <span>{tenant.label}{tenant.esActual ? ' (propietario)' : ''}</span>
        </label>)}
      </div>
      <DialogFooter><Button variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button disabled={loading || errorCarga || saving} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar alcance'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
