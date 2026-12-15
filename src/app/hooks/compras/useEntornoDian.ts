// Entorno de la DIAN al que apunta la transmisión (host real de apisdominios), reutilizable en cualquier pantalla DIAN.
import { useEffect, useState } from 'react';
import { avisosDeEntorno, obtenerEntornoDian, type AmbienteTransmisionDian, type EntornoDian } from '@/app/services/dianService';

/**
 * Consulta una vez a qué ambiente y host apunta la transmisión. Es informativo: si falla, `error` trae el motivo y la pantalla
 * sigue funcionando.
 * @param ambienteSeleccionado Ambiente elegido en pantalla (si lo hay) para avisar cuando no coincide con el host real.
 */
export function useEntornoDian(ambienteSeleccionado?: AmbienteTransmisionDian) {
  const [entorno, setEntorno] = useState<EntornoDian | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    obtenerEntornoDian()
      .then((e) => { if (activo) setEntorno(e); })
      .catch((e: unknown) => { if (activo) setError((e as Error)?.message || 'sin respuesta del servidor'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  return { entorno, error, cargando, avisos: avisosDeEntorno(entorno, ambienteSeleccionado) };
}
