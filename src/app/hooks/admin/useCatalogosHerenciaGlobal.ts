import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getCatalogo, getTenants } from '@/app/services/admin/herenciaGlobalReglaService';
import type { TenantGlobalOpcion, CatalogoHerenciaGlobal } from '@/app/types/herenciaGlobalRegla';

/** Carga y vigencia de catalogos; no selecciona permisos ni ejecuta escrituras. */
export function useCatalogosHerenciaGlobal(tenantId: string, seleccionarTenant: (id: string) => void) {
  const [tenants, setTenants] = useState<TenantGlobalOpcion[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogoHerenciaGlobal | null>(null);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const activo = useRef(true);
  const tenantActual = useRef(tenantId);
  const secuencia = useRef(0);
  const catalogoTenant = useRef('');
  tenantActual.current = tenantId;

  useEffect(() => {
    activo.current = true;
    return () => { activo.current = false; secuencia.current++; };
  }, []);

  const cargarCatalogo = useCallback(async (id: string): Promise<CatalogoHerenciaGlobal | null> => {
    if (!activo.current || id !== tenantActual.current) return null;
    const solicitud = ++secuencia.current;
    const vigente = () => activo.current && solicitud === secuencia.current && id === tenantActual.current;
    if (!id) { catalogoTenant.current = ''; setCatalogo(null); setLoadingCatalogo(false); return null; }
    setLoadingCatalogo(true);
    try {
      const response = await getCatalogo(id);
      if (!vigente()) return null;
      const data = (response?.data ?? null) as CatalogoHerenciaGlobal | null;
      catalogoTenant.current = id;
      setCatalogo(data);
      return data;
    } catch (error) {
      if (vigente()) {
        setCatalogo(null);
        toast.error((error as Error)?.message || 'No se pudo cargar la regla global del tenant.');
      }
      return null;
    } finally { if (vigente()) setLoadingCatalogo(false); }
  }, []);

  useEffect(() => {
    let vigente = true;
    setLoadingTenants(true);
    void getTenants().then(response => {
      if (!vigente) return;
      const lista = Array.isArray(response?.data) ? response.data as TenantGlobalOpcion[] : [];
      setTenants(lista);
      if (lista.length === 1) seleccionarTenant(lista[0].id);
    }).catch(error => {
      if (vigente) toast.error(error?.message || 'No se pudieron cargar los tenant globales.');
    }).finally(() => { if (vigente) setLoadingTenants(false); });
    return () => { vigente = false; };
  }, [seleccionarTenant]);

  useEffect(() => {
    catalogoTenant.current = '';
    setCatalogo(null);
    void cargarCatalogo(tenantId);
    return () => { secuencia.current++; };
  }, [tenantId, cargarCatalogo]);

  return { tenants, catalogo: catalogoTenant.current === tenantId ? catalogo : null,
    loadingTenants, loadingCatalogo, cargarCatalogo };
}
