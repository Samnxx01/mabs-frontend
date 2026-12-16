import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { consultarTiemposWompi, guardarTiemposWompi, type DominioPagoWompi, type TiemposPagoWompi, type DuracionWompi } from '@/app/services/tiemposWompiService';

export function useTiemposWompi(dominio: DominioPagoWompi) {
  const [form, setForm] = useState<TiemposPagoWompi | null>(null);
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false), [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    consultarTiemposWompi(dominio).then(data => {
      if (active) { setForm(data.configuracion); setDirty(false); }
    }).catch(err => { if (active) setError(err.message || 'No se pudieron cargar los tiempos de pago.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dominio, revision]);
  useParametrizacionRealtime([dominio === 'membresia' ? 'membresia-parametrizacion' : 'tiempos-wompi-productos'],
    () => setRevision(value => value + 1), !saving, dirty);
  const cambiar = (key: 'esperaConfirmacion' | 'timeoutHttp', value: Partial<DuracionWompi>) => {
    setDirty(true); setForm(prev => prev ? { ...prev, [key]: { ...prev[key], ...value } } : prev);
  };
  const guardar = async () => {
    if (!form || saving) return;
    setSaving(true);
    try {
      const data = await guardarTiemposWompi(dominio, form);
      setForm(data.configuracion); setDirty(false); toast.success('Tiempos de Wompi guardados.');
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };
  return { form, loading, saving, error, cambiar, guardar, recargar: () => setRevision(value => value + 1) };
}
