import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import pipelineBComisionService from '@/app/services/pipelineBComisionService';

/** Reencolado de comisiones Pipeline B: una sola ejecución a la vez y aviso del resultado. */
export function useReencolarPipelineB() {
  const [reencolando, setReencolando] = useState(false);
  const enCurso = useRef(false);

  const reencolar = async (): Promise<boolean> => {
    if (enCurso.current) return false;
    enCurso.current = true;
    setReencolando(true);
    try {
      const result = await pipelineBComisionService.reencolar({ scan: true, limit: 50, fixOrigen: true });
      if (result.evaluadas === 0) {
        toast.info(result.msg || 'No hay auditorías pendientes de comisión.');
      } else if (result.afectadas > 0) {
        toast.success(`${result.evaluadas} reencolamiento(s): ${result.afectadas} con afectación y ${result.sinAfectacion} sin cambios.`);
      } else {
        toast.info(result.msg || `${result.evaluadas} reencolamiento(s), ninguno produjo cambios.`);
      }
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo reencolar comisiones Pipeline B.');
      return false;
    } finally {
      enCurso.current = false;
      setReencolando(false);
    }
  };

  return { reencolando, reencolar };
}
