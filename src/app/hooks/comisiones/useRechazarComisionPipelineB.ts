import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import pipelineBComisionService from '@/app/services/pipelineBComisionService';

/** Rechazo de una comisión Pipeline B con su motivo. */
export function useRechazarComisionPipelineB() {
  const [rechazando, setRechazando] = useState(false);
  const enCurso = useRef(false);

  const rechazar = async (ventasComissionId: string, motivo: string): Promise<boolean> => {
    if (enCurso.current) return false;
    enCurso.current = true;
    setRechazando(true);
    try {
      await pipelineBComisionService.rechazar(ventasComissionId, motivo);
      toast.success('Comisión rechazada.');
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo rechazar la comisión.');
      return false;
    } finally {
      enCurso.current = false;
      setRechazando(false);
    }
  };

  return { rechazando, rechazar };
}
