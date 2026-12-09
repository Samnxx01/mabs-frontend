import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import type { ColombiaBankCatalogItem } from '@/types/common';
import { getPerfilSeguridadListarBancosColombia, postPerfilSeguridadSincronizacionBancosColombia } from '@/app/services/perfil/bancosCatalogoAdminService';
import { useBancosRealtime } from '@/app/realtime/useBancosRealtime';

/** Carga/sincroniza la fuente oficial. Los resultados pertenecen a la sesion que los solicito. */
export function useBancosCatalogoAdmin({ token, scopeKey = '' }: { token?: string; scopeKey?: string }) {
  const contexto = useRef({ token, scopeKey });
  if (contexto.current.token !== token || contexto.current.scopeKey !== scopeKey) contexto.current = { token, scopeKey };
  const scope = contexto.current, activo = useRef(false), cargado = useRef<object | null>(null);
  const lectura = useRef(0), operacion = useRef(false), refrescoPendiente = useRef(false);
  const [bancos, setBancos] = useState<ColombiaBankCatalogItem[]>([]);
  const [loading, setLoading] = useState(true), [syncing, setSyncing] = useState(false);
  const actual = () => activo.current && contexto.current === scope;
  useEffect(() => { activo.current = true; return () => { activo.current = false; ++lectura.current; }; }, []);
  const loadBancos = async () => {
    if (!actual()) return;
    const tokenLectura = ++lectura.current; setLoading(true);
    const vigente = () => actual() && tokenLectura === lectura.current;
    try {
      const res = await getPerfilSeguridadListarBancosColombia();
      if (!vigente()) return;
      if (res?.ok) { cargado.current = scope; setBancos(Array.isArray(res.bancos) ? res.bancos : []); }
      else toast.error(res?.msg || 'No se pudo cargar el catálogo de bancos');
    } catch { if (vigente()) toast.error('Error cargando el catálogo de bancos'); }
    finally { if (vigente()) setLoading(false); }
  };
  const refrescarActual = useRef(loadBancos);
  refrescarActual.current = loadBancos;
  useEffect(() => {
    setBancos([]); refrescoPendiente.current = false; void loadBancos();
    return () => { ++lectura.current; };
  }, [token, scopeKey]);
  useBancosRealtime('colombia', async () => {
    if (operacion.current) { refrescoPendiente.current = true; return; }
    await loadBancos();
  });
  const handleSync = async () => {
    if (!actual() || operacion.current) return;
    operacion.current = true; ++lectura.current; setLoading(false); setSyncing(true);
    try {
      const res = await postPerfilSeguridadSincronizacionBancosColombia();
      if (!actual()) return;
      if (!res?.ok) { toast.error(res?.msg || 'No se pudo sincronizar el catálogo'); return; }
      cargado.current = scope; setBancos(Array.isArray(res.bancos) ? res.bancos : []);
      toast.success(res?.msg || 'Catálogo de bancos sincronizado');
    } catch { if (actual()) toast.error('Error sincronizando el catálogo de bancos'); }
    finally {
      operacion.current = false;
      if (activo.current) setSyncing(false);
      // Un cambio de otra sincronizacion durante la operacion se reconcilia con un GET, nunca otro POST.
      if (activo.current && refrescoPendiente.current) { refrescoPendiente.current = false; await refrescarActual.current(); }
    }
  };
  return { bancos: cargado.current === scope ? bancos : [], loading, syncing, handleSync };
}
