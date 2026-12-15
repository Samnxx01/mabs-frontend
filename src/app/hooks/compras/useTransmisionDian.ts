// Estado de la parametrización de transmisión a la DIAN del tenant (pestaña «Transmisión» de Configuración DIAN).
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  guardarTransmisionDian,
  obtenerTransmisionDian,
  TRANSMISION_DIAN_INICIAL,
  type DianTransmisionConfig,
} from '@/app/services/dianService';

/** Carga, edita y guarda la parametrización de transmisión; guardar es contable: sin optimismo, bloquea hasta la respuesta. */
export function useTransmisionDian() {
  const [form, setForm] = useState<DianTransmisionConfig>(TRANSMISION_DIAN_INICIAL);
  const [guardado, setGuardado] = useState<DianTransmisionConfig>(TRANSMISION_DIAN_INICIAL);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    obtenerTransmisionDian()
      .then((config) => { if (activo) { setForm(config); setGuardado(config); } })
      .catch((e: unknown) => { if (activo) setError((e as Error)?.message || 'No se pudo cargar la parametrización de transmisión.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  const editar = useCallback((cambios: Partial<DianTransmisionConfig>) => setForm((f) => ({ ...f, ...cambios })), []);

  const guardar = useCallback(async () => {
    setGuardando(true);
    setError(null);
    try {
      const config = await guardarTransmisionDian(form);
      setForm(config);
      setGuardado(config);
      toast.success('Parametrización de transmisión guardada.');
    } catch (e: unknown) {
      const mensaje = (e as Error)?.message || 'No se pudo guardar la parametrización de transmisión.';
      setError(mensaje);
      toast.error(mensaje, { toastId: mensaje });
    } finally {
      setGuardando(false);
    }
  }, [form]);

  const descartar = useCallback(() => setForm(guardado), [guardado]);
  const sucio = JSON.stringify(form) !== JSON.stringify(guardado);

  return { form, cargando, guardando, error, sucio, editar, guardar, descartar };
}
