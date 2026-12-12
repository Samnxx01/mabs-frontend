// Paginación en cliente de la respuesta de un endpoint.
import { useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { columnasDeFilas, extraerFilas } from '@/app/utils/filasRespuesta';

/** @param response Respuesta cruda; al cambiar vuelve a la primera página. */
export function useTablaRespuesta(response: unknown) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // Al cambiar la respuesta o el tamaño de página se vuelve a la primera página.
  useAjustarAlCambiar([response, pageSize], () => setPage(1));
  const rows = useMemo(() => extraerFilas(response), [response]);
  const columns = useMemo(() => columnasDeFilas(rows), [rows]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const visible = rows.slice((page - 1) * pageSize, page * pageSize);

  return { page, setPage, pageSize, setPageSize, rows, columns, pages, visible };
}
