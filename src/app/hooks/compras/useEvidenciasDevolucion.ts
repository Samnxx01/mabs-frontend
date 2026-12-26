/**
 * Hook de las evidencias de una devolución: adjuntar (con validación previa), ver (abre el archivo en otra pestaña) y
 * quitar. Tras cada cambio invalida el detalle para que la lista salga del servidor. Las reglas puras viven en
 * `utils/compras/evidenciaDevolucion` y el HTTP en `devolucionCompraService`.
 * EN: Purchase-return evidence hook (attach, view, remove).
 */
import { useCallback, useState } from 'react';
import { CLAVES_COMPRAS, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { adjuntarEvidenciaDevolucion, descargarEvidenciaDevolucion, quitarEvidenciaDevolucion } from '@/app/services/compras/devolucionCompraService';
import { validarArchivoEvidencia } from '@/app/utils/compras/evidenciaDevolucion';

/**
 * @param devolucionId Id público de la devolución. @param actuales Evidencias ya adjuntas (para el máximo).
 */
export function useEvidenciasDevolucion(devolucionId: string, actuales: number) {
  const [procesando, setProcesando] = useState<string | null>(null);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [mensaje, setMensaje] = useState('');

  const refrescar = useCallback(() => {
    comprasCacheStore.invalidar(`${CLAVES_COMPRAS.devolucionDetalle}${devolucionId}`);
  }, [devolucionId]);

  const adjuntar = useCallback(async (archivo: File | null): Promise<void> => {
    const invalido = validarArchivoEvidencia(archivo, actuales);
    if (invalido || !archivo) { setError(new ErrorCompras(invalido ?? 'Elija un archivo.')); return; }
    setProcesando('adjuntar'); setError(null); setMensaje('');
    try {
      await adjuntarEvidenciaDevolucion(devolucionId, archivo);
      setMensaje(`Evidencia «${archivo.name}» adjuntada.`);
    } catch (e) {
      setError(traducirErrorCompras(e, 'No se pudo adjuntar la evidencia.'));
    } finally {
      refrescar(); setProcesando(null);
    }
  }, [devolucionId, actuales, refrescar]);

  const ver = useCallback(async (evidenciaId: string): Promise<void> => {
    setError(null);
    try {
      const url = URL.createObjectURL(await descargarEvidenciaDevolucion(devolucionId, evidenciaId));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setError(traducirErrorCompras(e, 'No se pudo abrir la evidencia.')); }
  }, [devolucionId]);

  const quitar = useCallback(async (evidenciaId: string): Promise<void> => {
    setProcesando(evidenciaId); setError(null); setMensaje('');
    try {
      await quitarEvidenciaDevolucion(devolucionId, evidenciaId);
      setMensaje('Evidencia quitada.');
    } catch (e) {
      setError(traducirErrorCompras(e, 'No se pudo quitar la evidencia.'));
    } finally {
      refrescar(); setProcesando(null);
    }
  }, [devolucionId, refrescar]);

  return { procesando, error, mensaje, adjuntar, ver, quitar };
}
