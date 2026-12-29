/**
 * Página de documentos soporte emitidos (10 por página por defecto). Cancela la petición anterior al cambiar de página
 * o de tamaño y descarta respuestas obsoletas. `recargar` vuelve a pedir la página actual (p. ej. tras emitir).
 * EN: Paginated list of issued support documents with stale-response protection.
 */
import { useCallback, useEffect, useState } from 'react';
import { listarDocumentosSoporte } from '@/app/services/facturacion/documentoSoporteService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import type { DocumentoSoporteEmitido } from '@/app/types/documentoSoporte';

export type TamanoPaginaSoporte = 10 | 20 | 50;

export function useDocumentosSoporte() {
  const [page, setPage] = useState(1);
  const [limite, setLimite] = useState<TamanoPaginaSoporte>(10);
  const [version, setVersion] = useState(0);
  // Resultado etiquetado con la petición que lo produjo: «cargando» se deriva sin setState dentro del efecto.
  const clave = `${page}|${limite}|${version}`;
  const [resultado, setResultado] = useState<{ clave: string | null; datos: DocumentoSoporteEmitido[]; hayMas: boolean; error: string | null }>(
    { clave: null, datos: [], hayMas: false, error: null },
  );

  useEffect(() => {
    const control = new AbortController();
    listarDocumentosSoporte({ page, limite }, control.signal)
      .then((r) => {
        if (control.signal.aborted) return;
        // Página vacía más allá de la primera (p. ej. tras cambiar el tamaño): retrocede.
        if (r.datos.length === 0 && page > 1) { setPage((p) => Math.max(1, p - 1)); return; }
        setResultado({ clave, datos: r.datos, hayMas: r.hayMas, error: null });
      })
      .catch((e: unknown) => {
        if (!control.signal.aborted) setResultado((prev) => ({ ...prev, clave, error: extractApiErrorMessage(e) }));
      });
    return () => control.abort();
  }, [page, limite, clave]);

  const cargando = resultado.clave !== clave;
  const error = cargando ? null : resultado.error;
  const datos = resultado.datos;
  const hayMas = !cargando && resultado.hayMas;

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  const cambiarLimite = useCallback((valor: TamanoPaginaSoporte) => { setLimite(valor); setPage(1); }, []);
  const siguiente = useCallback(() => setPage((p) => p + 1), []);
  const anterior = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);

  return { datos, page, limite, hayMas, cargando, error, recargar, cambiarLimite, siguiente, anterior };
}
