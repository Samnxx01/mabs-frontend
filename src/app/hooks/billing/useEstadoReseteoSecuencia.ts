/**
 * Estado del reseteo de la secuencia seleccionada (sandbox/producción DIAN, ciclo, bloqueo e historial).
 * - Petición: billingSecuencialService.estadoReseteo(codigo) al abrir o cambiar de secuencia, y otra vez cuando cambia
 *   `version` (contador/emisiones: tras resetear, recalcular o emitir).
 * - Cancelación: aborta la petición anterior al cambiar de secuencia o al desmontar; descarta respuestas obsoletas.
 * - Caché: no (dato pequeño y que cambia con cada reseteo).
 * - Tiempo real: el evento `secuencias` (reseteo o emisión confirmados en otra sesión) vuelve a consultar el estado.
 * - Ambiente DIAN de la secuencia: `cambiarAmbiente` lo guarda (billingSecuencialService.asignarAmbienteDian), bloquea el
 *   selector mientras guarda y vuelve a consultar el estado.
 * EN: Reset status hook for the selected sequence.
 */
import { useCallback, useEffect, useState } from 'react';
import billingSecuencialService from '@/app/services/billingSecuencialService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import type { EstadoReseteoSecuencia, OpcionAmbienteSecuencia } from '@/app/utils/billing/estadoReseteoSecuencia';

/**
 * @param codigo Código de la secuencia; vacío no consulta.
 * @param habilitado `false` mientras el modal está cerrado.
 * @param version Valor que, al cambiar, fuerza recargar (p. ej. `${contador}|${emisiones}`).
 */
export function useEstadoReseteoSecuencia(codigo: string, habilitado: boolean, version: string) {
  const activo = habilitado && Boolean(codigo);
  const [resultado, setResultado] = useState<{ codigo: string; clave: string; estado: EstadoReseteoSecuencia | null; error: string | null } | null>(null);
  const [senal, setSenal] = useState(0);
  const [guardandoAmbiente, setGuardandoAmbiente] = useState(false);
  const [errorAmbiente, setErrorAmbiente] = useState<string | null>(null);
  const clave = `${codigo}|${version}|${senal}`;
  // El ciclo y el historial cambian con cada reseteo aunque el contador visible no cambie.
  useParametrizacionRealtime(['secuencias'], () => setSenal((n) => n + 1), activo);

  useEffect(() => {
    if (!activo) return undefined;
    const control = new AbortController();
    billingSecuencialService.estadoReseteo(codigo, control.signal)
      .then((estado) => { if (!control.signal.aborted) setResultado({ codigo, clave, estado, error: null }); })
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setResultado({ codigo, clave, estado: null, error: e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar el estado del reseteo.' });
      });
    return () => control.abort();
  }, [activo, codigo, clave]);

  /** Guarda el ambiente DIAN de la secuencia ('' = seguir la configuración activa) y recarga el estado. */
  const cambiarAmbiente = useCallback(async (valor: OpcionAmbienteSecuencia) => {
    if (!codigo || guardandoAmbiente) return;
    setGuardandoAmbiente(true); setErrorAmbiente(null);
    try {
      await billingSecuencialService.asignarAmbienteDian(codigo, valor === '' ? null : valor);
      setSenal((n) => n + 1);
    } catch (e: unknown) {
      setErrorAmbiente(e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar el ambiente de la secuencia.');
    } finally {
      setGuardandoAmbiente(false);
    }
  }, [codigo, guardandoAmbiente]);

  // Lo de otra secuencia no se muestra; lo de la misma se conserva mientras se recarga (sin parpadeo).
  const vigente = activo && resultado?.codigo === codigo ? resultado : null;
  return {
    estado: vigente?.estado ?? null,
    error: vigente?.error ?? null,
    cargando: activo && resultado?.clave !== clave,
    guardandoAmbiente,
    errorAmbiente,
    cambiarAmbiente,
  };
}
