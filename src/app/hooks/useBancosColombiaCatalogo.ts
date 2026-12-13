import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/app/services/api';
import type { ColombiaBankCatalogItem } from '@/types/common';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export function useBancosColombiaCatalogo(): {
  bancos: ColombiaBankCatalogItem[];
  loading: boolean;
  recargar: () => Promise<void>;
} {
  const [bancos, setBancos] = useState<ColombiaBankCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);

  /** Lee el catálogo sin marcar `loading` (al montar ya nace en true). */
  const leer = useCallback((): Promise<void> => apiFetch(`${API_BASE_URL}/perfil/seguridad/listar/bancos-colombia`, { method: 'GET' })
    .then((res) => { if (res?.ok) setBancos(Array.isArray(res.bancos) ? res.bancos : []); })
    .catch((error) => { console.error('Error cargando catálogo de bancos de Colombia:', error); })
    .finally(() => { setLoading(false); }), []);

  const cargar = useCallback(async (): Promise<void> => {
    setLoading(true);
    await leer();
  }, [leer]);

  useEffect(() => {
    void leer();
  }, [leer]);

  return { bancos, loading, recargar: cargar };
}
