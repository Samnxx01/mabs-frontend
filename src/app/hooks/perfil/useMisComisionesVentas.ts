import { useEffect, useState } from 'react';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { consultarMisComisionesVentas, type ComisionesVentasPagina } from '@/app/services/comisionesVentasPerfilService';
export function useMisComisionesVentas(open: boolean) {
  const [page, setPage] = useState(1), [revision, setRevision] = useState(0);
  const [data, setData] = useState<ComisionesVentasPagina | null>(null);
  const [loading, setLoading] = useState(false), [error, setError] = useState('');
  useComisionesRealtime(() => setRevision(v => v + 1), open);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setLoading(true); setError('');
    consultarMisComisionesVentas(page).then(result => { if (vigente) setData(result); })
      .catch(err => { if (vigente) setError(err instanceof Error ? err.message : 'No se pudieron cargar tus comisiones.'); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, page, revision]);
  return { data, loading, error, page, setPage, recargar: () => setRevision(v => v + 1) };
}
