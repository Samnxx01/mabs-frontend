import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { getCarritoAdminAlcanceVisualizacion, putCarritoAdminAlcanceVisualizacion } from '@/app/services/admin/alcancePedidosModalService';
type Tenant = { tenantId: string; label: string; esActual: boolean };

/** Ciclo de vida y guardado del alcance; permisos y tenants se validan en backend. */
export function useAlcancePedidos({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const escrituraEnCurso = useRef(false);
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
    if (!open || loading || errorCarga || saving || escrituraEnCurso.current) return;
    escrituraEnCurso.current = true;
    setSaving(true);
    try {
      await putCarritoAdminAlcanceVisualizacion(seleccionados);
      toast.success('Alcance de pedidos y seguimiento actualizado.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el alcance.');
    } finally { escrituraEnCurso.current = false; setSaving(false); }
  };
  return { tenants, seleccionados, setSeleccionados, setDirty, loading, errorCarga, saving, guardar };
}
