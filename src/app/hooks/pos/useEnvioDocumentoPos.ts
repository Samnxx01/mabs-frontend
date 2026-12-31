/**
 * Envío manual a la DIAN de un tiquete POS pendiente o fallido (cajas en envío MANUAL). Un envío a la vez: el botón
 * queda bloqueado mientras la petición está en curso y no se reintenta solo (es una escritura).
 * EN: Manual DIAN sending of a pending POS document.
 */
import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import { transmitirDocumentoPos } from '@/app/services/pos/documentoPosService';
import { etiquetaEstadoPos } from '@/app/utils/documentoPos';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import type { DocumentoPosEmitido } from '@/app/types/documentoPos';

/** @param alEnviar Recibe el documento con su nuevo estado (recargar la lista, actualizar el panel). */
export function useEnvioDocumentoPos(alEnviar: (documento: DocumentoPosEmitido) => void) {
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const enCurso = useRef(false);
  const enviar = useCallback(async (id: string) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setEnviandoId(id);
    try {
      const documento = await transmitirDocumentoPos(id);
      const texto = `Tiquete POS ${documento.numero}: ${etiquetaEstadoPos(documento.estado)}.`;
      if (documento.estado === 'ACEPTADO' || documento.estado === 'ENVIADO') toast.success(texto); else toast.error(documento.mensaje ? `${texto} ${documento.mensaje}` : texto);
      alEnviar(documento);
    } catch (e) {
      toast.error(extractApiErrorMessage(e));
    } finally {
      enCurso.current = false;
      setEnviandoId(null);
    }
  }, [alEnviar]);
  return { enviandoId, enviar };
}

export type EnvioDocumentoPos = ReturnType<typeof useEnvioDocumentoPos>;
