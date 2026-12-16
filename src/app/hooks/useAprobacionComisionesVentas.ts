import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { consultarAprobacionComisionesVentas, guardarAprobacionComisionesVentas } from '@/app/services/comisionesVentasPerfilService';
export function useAprobacionComisionesVentas(open: boolean) {
  const [modo, setModo] = useState<'MANUAL' | 'AUTOMATICA'>('MANUAL');
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    let vigente = true; setLoading(true); setError('');
    consultarAprobacionComisionesVentas().then(value => { if (vigente) setModo(value); })
      .catch(err => { if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar la configuración.'); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open]);
  const guardar = async () => {
    setSaving(true);
    try { await guardarAprobacionComisionesVentas(modo); toast.success('Configuración de comisiones guardada.'); return true; }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar.'); return false; }
    finally { setSaving(false); }
  };
  return { modo, setModo, loading, saving, error, guardar };
}
