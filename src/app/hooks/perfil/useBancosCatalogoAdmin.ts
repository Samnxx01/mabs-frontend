import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import type { ColombiaBankCatalogItem } from '@/types/common';
import { getPerfilSeguridadListarBancosColombia, postPerfilSeguridadSincronizacionBancosColombia } from '@/app/services/perfil/bancosCatalogoAdminService';
import { useBancosRealtime } from '@/app/realtime/useBancosRealtime';

/** Carga/sincroniza la fuente oficial. Los resultados pertenecen a la sesion que los solicito. */
export function useBancosCatalogoAdmin({ token, scopeKey = '' }: { token?: string; scopeKey?: string }) {
  // El ámbito es un objeto nuevo por sesión/ámbito; se renueva durante el render al comparar con el valor previo (sin escribir refs).
  const [ambito, setAmbito] = useState({ token, scopeKey });
  let scope = ambito;
  const cambioAmbito = ambito.token !== token || ambito.scopeKey !== scopeKey;
  if (cambioAmbito) { scope = { token, scopeKey }; setAmbito(scope); }
  const contexto = useRef(scope), activo = useRef(false), [cargado, setCargado] = useState<object | null>(null);
  const lectura = useRef(0), operacion = useRef(false), refrescoPendiente = useRef(false);
  const [bancos, setBancos] = useState<ColombiaBankCatalogItem[]>([]);
  const [loading, setLoading] = useState(true), [syncing, setSyncing] = useState(false);
  // Al cambiar de sesión/ámbito se vacía la lista y se marca la carga durante el render.
  if (cambioAmbito) { setBancos([]); setLoading(true); }
  const actual = () => activo.current && contexto.current === scope;
  // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
  useEffect(() => { activo.current = true; const lecturaCierre = lectura; return () => { activo.current = false; ++lecturaCierre.current; }; }, []);
  /** Pide el catálogo sin marcar la carga. */
  const leerBancos = (): Promise<void> => {
    if (!actual()) return Promise.resolve();
    const tokenLectura = ++lectura.current;
    const vigente = () => actual() && tokenLectura === lectura.current;
    return getPerfilSeguridadListarBancosColombia()
      .then((res) => {
        if (!vigente()) return;
        if (res?.ok) { setCargado(scope); setBancos(Array.isArray(res.bancos) ? res.bancos : []); }
        else toast.error(res?.msg || 'No se pudo cargar el catálogo de bancos');
      })
      .catch(() => { if (vigente()) toast.error('Error cargando el catálogo de bancos'); })
      .finally(() => { if (vigente()) setLoading(false); });
  };
  const loadBancos = async () => {
    if (!actual()) return;
    setLoading(true);
    await leerBancos();
  };
  const refrescarActual = useRef(loadBancos);
  // El ámbito y la última versión de la carga se sincronizan antes que el resto de efectos (se declaran primero).
  useEffect(() => { contexto.current = scope; refrescarActual.current = loadBancos; });
  useEffect(() => {
    refrescoPendiente.current = false; void leerBancos();
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const lecturaCierre = lectura; return () => { ++lecturaCierre.current; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Se recarga solo al cambiar sesión/ámbito; leerBancos se recrea en cada render y repetiría la petición.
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
      setCargado(scope); setBancos(Array.isArray(res.bancos) ? res.bancos : []);
      toast.success(res?.msg || 'Catálogo de bancos sincronizado');
    } catch { if (actual()) toast.error('Error sincronizando el catálogo de bancos'); }
    finally {
      operacion.current = false;
      if (activo.current) setSyncing(false);
      // Un cambio de otra sincronizacion durante la operacion se reconcilia con un GET, nunca otro POST.
      if (activo.current && refrescoPendiente.current) { refrescoPendiente.current = false; await refrescarActual.current(); }
    }
  };
  return { bancos: cargado === scope ? bancos : [], loading, syncing, handleSync };
}
