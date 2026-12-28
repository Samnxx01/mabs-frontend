/**
 * Auditoría general de reseteos de secuencias de venta, filtrable por tipo y paginada.
 * - Petición: billingSecuencialService.listarAuditoriaReseteos al abrir, al cambiar de tipo o de página.
 * - Cancelación: aborta la petición anterior al cambiar filtro/página o al cerrar; descarta respuestas obsoletas.
 * - Caché: no. Límite: 50 por página.
 * - Tiempo real: el evento de parametrización `secuencias` (reseteo confirmado en otra sesión) recarga la página visible.
 * EN: Paginated reset audit hook, filterable by sequence type.
 */
import { useEffect, useState } from 'react';
import billingSecuencialService from '@/app/services/billingSecuencialService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import type { PaginaAuditoriaReseteos } from '@/app/utils/billing/estadoReseteoSecuencia';

const LIMITE = 50;

/** @param abierto La auditoría solo se consulta con el diálogo abierto. */
export function useAuditoriaReseteos(abierto: boolean) {
  const [codigo, setCodigo] = useState('');
  const [page, setPage] = useState(1);
  const [recarga, setRecarga] = useState(0);
  const [resultado, setResultado] = useState<{ clave: string; pagina: PaginaAuditoriaReseteos | null; error: string | null } | null>(null);
  const clave = `${codigo}|${page}|${recarga}`;
  // Un reseteo confirmado (aquí o en otra sesión) agrega una fila de auditoría: se recarga solo con el diálogo abierto.
  useParametrizacionRealtime(['secuencias'], () => setRecarga((n) => n + 1), abierto);

  useEffect(() => {
    if (!abierto) return undefined;
    const control = new AbortController();
    billingSecuencialService.listarAuditoriaReseteos({ codigo: codigo || undefined, page, limit: LIMITE }, control.signal)
      .then((pagina) => { if (!control.signal.aborted) setResultado({ clave, pagina, error: null }); })
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setResultado({ clave, pagina: null, error: e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo cargar la auditoría.' });
      });
    return () => control.abort();
  }, [abierto, codigo, page, clave]);

  return {
    codigo,
    /** Cambia el tipo y vuelve a la página 1. */
    filtrarPorTipo: (valor: string) => { setCodigo(valor); setPage(1); },
    page,
    irAPagina: (n: number) => setPage(Math.max(1, n)),
    recargar: () => setRecarga((n) => n + 1),
    pagina: resultado?.pagina ?? null,
    error: resultado?.clave === clave ? resultado.error : null,
    cargando: abierto && resultado?.clave !== clave,
  };
}
