/**
 * Página de documentos equivalentes POS emitidos en el turno (10 por página por defecto). Cancela la petición anterior
 * al cambiar de página, tamaño o turno y descarta respuestas obsoletas. `recargar` vuelve a pedir la página actual.
 * EN: Paginated list of issued POS documents of the shift, with stale-response protection.
 */
import { useCallback, useEffect, useState } from 'react';
import { listarDocumentosPos } from '@/app/services/pos/documentoPosService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import type { DocumentoPosEmitido } from '@/app/types/documentoPos';

export type TamanoPaginaPos = 10 | 20 | 50;

export function useDocumentosPos(turnoId: string | null) {
  const [page, setPage] = useState(1);
  const [limite, setLimite] = useState<TamanoPaginaPos>(10);
  const [version, setVersion] = useState(0);
  // Resultado etiquetado con la petición que lo produjo: «cargando» se deriva sin setState dentro del efecto.
  const clave = `${turnoId ?? ''}|${page}|${limite}|${version}`;
  const [resultado, setResultado] = useState<{ clave: string | null; datos: DocumentoPosEmitido[]; hayMas: boolean; error: string | null }>(
    { clave: null, datos: [], hayMas: false, error: null },
  );

  useEffect(() => {
    if (!turnoId) return undefined;
    const control = new AbortController();
    listarDocumentosPos({ page, limite, turnoId }, control.signal)
      .then((r) => {
        if (control.signal.aborted) return;
        if (r.datos.length === 0 && page > 1) { setPage((p) => Math.max(1, p - 1)); return; }
        setResultado({ clave, datos: r.datos, hayMas: r.hayMas, error: null });
      })
      .catch((e: unknown) => {
        if (!control.signal.aborted) setResultado((prev) => ({ ...prev, clave, error: extractApiErrorMessage(e) }));
      });
    return () => control.abort();
  }, [turnoId, page, limite, clave]);

  const cargando = Boolean(turnoId) && resultado.clave !== clave;
  const datos = turnoId ? resultado.datos : [];

  return {
    datos, page, limite, cargando,
    hayMas: !cargando && resultado.hayMas,
    error: cargando ? null : resultado.error,
    recargar: useCallback(() => setVersion((v) => v + 1), []),
    cambiarLimite: useCallback((valor: TamanoPaginaPos) => { setLimite(valor); setPage(1); }, []),
    siguiente: useCallback(() => setPage((p) => p + 1), []),
    anterior: useCallback(() => setPage((p) => Math.max(1, p - 1)), []),
  };
}
