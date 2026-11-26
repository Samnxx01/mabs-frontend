import Precarga from '@/app/presentation/components/common/Precarga';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { getCarritoAdminAlcanceVisualizacion, putCarritoAdminAlcanceVisualizacion } from '@/app/services/admin/alcancePedidosModalService';

type Tenant = { tenantId: string; label: string; esActual: boolean };
type Props = { open: boolean; onClose: () => void; onSaved: () => void };
export default function AlcancePedidosModal({ open, onClose, onSaved }: Props) {
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorCarga, setErrorCarga] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setDirty(false);
    setSeleccionados([]);
    setTenants([]);
    setErrorCarga(false);
    setLoading(true);
    getCarritoAdminAlcanceVisualizacion().then((config) => {
      const rows = config.tenants;
      if (vigente) { setTenants(rows); setSeleccionados(config.tenantIds || []); }
    }).catch((error) => {
      if (vigente) { setErrorCarga(true); toast.error(error.message || 'No se pudieron cargar los tenants.'); }
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision]);
  useParametrizacionRealtime(['alcance-pedidos'], () => setRevision((v) => v + 1), open && !saving, dirty);
  const guardar = async () => {
    if (!open || loading || errorCarga || saving) return;
    setSaving(true);
    try {
      await putCarritoAdminAlcanceVisualizacion(seleccionados);
      toast.success('Alcance de pedidos y seguimiento actualizado.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el alcance.');
    } finally { setSaving(false); }
  };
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
