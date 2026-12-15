// Estado de la parametrización de transmisión a la DIAN del tenant (pestaña «Transmisión» de Configuración DIAN).
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  avisosDeEntorno,
  guardarTransmisionDian,
  obtenerEntornoDian,
  obtenerTransmisionDian,
  TRANSMISION_DIAN_INICIAL,
  type DianTransmisionConfig,
  type EntornoDian,
} from '@/app/services/dianService';

/** Carga, edita y guarda la parametrización de transmisión; guardar es contable: sin optimismo, bloquea hasta la respuesta. */
export function useTransmisionDian() {
  const [form, setForm] = useState<DianTransmisionConfig>(TRANSMISION_DIAN_INICIAL);
  const [guardado, setGuardado] = useState<DianTransmisionConfig>(TRANSMISION_DIAN_INICIAL);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entorno, setEntorno] = useState<EntornoDian | null>(null);
  const [errorEntorno, setErrorEntorno] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    obtenerTransmisionDian()
      .then((config) => { if (activo) { setForm(config); setGuardado(config); } })
      .catch((e: unknown) => { if (activo) setError((e as Error)?.message || 'No se pudo cargar la parametrización de transmisión.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  // El entorno real es informativo: si falla no bloquea la pantalla, solo no se muestra el indicador.
  useEffect(() => {
    let activo = true;
    obtenerEntornoDian()
      .then((e) => { if (activo) setEntorno(e); })
      .catch((e: unknown) => { if (activo) setErrorEntorno((e as Error)?.message || 'sin respuesta del servidor'); });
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

  const avisos = avisosDeEntorno(entorno, form.environment);

  return { form, entorno, errorEntorno, avisos, cargando, guardando, error, sucio, editar, guardar, descartar };
}
