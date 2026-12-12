// Paginación en cliente de la respuesta de un endpoint.
import { useEffect, useMemo, useState } from 'react';
import { columnasDeFilas, extraerFilas } from '@/app/utils/filasRespuesta';

/** @param response Respuesta cruda; al cambiar vuelve a la primera página. */
export function useTablaRespuesta(response: unknown) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const rows = useMemo(() => extraerFilas(response), [response]);
  const columns = useMemo(() => columnasDeFilas(rows), [rows]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const visible = rows.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => setPage(1), [response, pageSize]);

  return { page, setPage, pageSize, setPageSize, rows, columns, pages, visible };
}
