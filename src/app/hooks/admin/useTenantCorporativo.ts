import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { getCorporativoListarCatalogoTenantCorporativo, postConfigPermisosCorporativoInicializarCatalogo, getCreacionUsuTenantGlobalSelects, getPermisosCorporativoListarNvlGlobal, getPermisosCorporativoListarNvlCorporativo, getCorporativoListarRolesTenantCorporativo, getConfiguracionListarCoporativoPerfilPublico, getConfigPermisosCorporativoListarTenant, getApi } from '@/app/services/admin/tenantCorporativoService';
import type { EndpointSpec, GenericSelectOption } from '@/app/types/tenantCorporativo';
import { ENDPOINTS } from '@/app/config/tenantCorporativoEndpoints';
import { mapSelectOptions, buildTenantCorporativoRequest } from '@/app/utils/tenantCorporativoFormulario';

export function useTenantCorporativo() {
  const [endpointModal, setEndpointModal] = useState<EndpointSpec | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, Record<string, string>>>({});
  const [result, setResult] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [selectOptions, setSelectOptions] = useState<Record<string, GenericSelectOption[]>>({});
  const [loadingSelects, setLoadingSelects] = useState(false);
  const [catalogItems, setCatalogItems] = useState<{ iud: string; tipo_comprador: string; sigla: string; esDefault: boolean }[]>([]);
  const [catalogItemsLoaded, setCatalogItemsLoaded] = useState(false);
  const [catalogSeedRunning, setCatalogSeedRunning] = useState(false);

  const loadCatalogItems = async () => {
    try {
      const res = await getCorporativoListarCatalogoTenantCorporativo();
      setCatalogItems(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // ignore
    } finally {
      setCatalogItemsLoaded(true);
    }
  };

  const handleCatalogSeedDefaults = async () => {
    setCatalogSeedRunning(true);
    try {
      const res = await postConfigPermisosCorporativoInicializarCatalogo();
      if (res?.sembrados?.length) {
        toast.success(`${res.sembrados.length} catálogo(s) por defecto creados`);
      } else {
        toast.info(res?.msg || 'Los catálogos por defecto ya existen');
      }
      await loadCatalogItems();
    } catch (err: any) {
      toast.error(err?.message || 'Error al inicializar');
    } finally {
      setCatalogSeedRunning(false);
    }
  };

  useEffect(() => {
    if (endpointModal?.id === 'perm-corporativo-guardar-catalogo') {
      setCatalogItemsLoaded(false);
      void loadCatalogItems();
    }
  }, [endpointModal?.id]);

  const endpointsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ENDPOINTS;
    return ENDPOINTS.filter((e) =>
      [e.title, e.path, e.description, e.method, e.section].join(' ').toLowerCase().includes(q)
    );
  }, [search]);

  const endpointGroups = useMemo(
    () => ({
      corporativo: endpointsFiltered.filter((e) => e.section === 'corporativo'),
      permisos: endpointsFiltered.filter((e) => e.section === 'permisos'),
      catalogos: endpointsFiltered.filter((e) => e.section === 'catalogos'),
      cargos: endpointsFiltered.filter((e) => e.section === 'cargos'),
    }),
    [endpointsFiltered]
  );

  useEffect(() => {
    const hydrateSelects = async () => {
      try {
        setLoadingSelects(true);
        const [globalSelectsRes, nvlGlobalRes, nvlCorpRes, rolesCorpRes, catalogoCorpRes, perfilCorpRes, tenantsCorpRes] =
          await Promise.allSettled([
            getCreacionUsuTenantGlobalSelects(),
            getPermisosCorporativoListarNvlGlobal(),
            getPermisosCorporativoListarNvlCorporativo(),
            getCorporativoListarRolesTenantCorporativo(),
            getCorporativoListarCatalogoTenantCorporativo(),
            getConfiguracionListarCoporativoPerfilPublico(),
            getConfigPermisosCorporativoListarTenant(),
          ]);

        const nextOptions: Record<string, GenericSelectOption[]> = {};

        if (globalSelectsRes.status === 'fulfilled') {
          const data = (globalSelectsRes.value as any)?.data || {};
          nextOptions.tipo_tenant = mapSelectOptions(data.tiposTenant, ['label', 'tipo_acceso_apis']);
          nextOptions.ownerType = mapSelectOptions(data.ownerTypes, ['label', 'tipo_comprador']);
          nextOptions.apisDominios = mapSelectOptions(
            Array.isArray(data.dominiosScope) ? data.dominiosScope : [],
            ['label', 'dominio']
          );
          nextOptions.accionesUsu = mapSelectOptions(data.acciones, ['label', 'method']);
          nextOptions.rolesMabs = mapSelectOptions(
            Array.isArray(data.rolesMabs)
              ? data.rolesMabs.filter((row: any) => !row.tenantCorporativo)
              : [],
            ['label', 'rol']
          );
        } else {
          console.warn('[TenantCorp] global/selects falló:', (globalSelectsRes as any).reason);
        }

        // Combinar nvl global (tenantCorporativo: null) + nvl corporativo para mostrar todos
        {
          const fromGlobal: any[] = nvlGlobalRes.status === 'fulfilled'
            ? ((nvlGlobalRes.value as any)?.data ?? [])
            : [];
          const fromCorp: any[] = nvlCorpRes.status === 'fulfilled'
            ? ((nvlCorpRes.value as any)?.data ?? [])
            : [];
          if (nvlGlobalRes.status === 'rejected') console.warn('[TenantCorp] nvl/global falló:', (nvlGlobalRes as any).reason);
          if (nvlCorpRes.status === 'rejected') console.warn('[TenantCorp] nvl/corporativo falló:', (nvlCorpRes as any).reason);
          const seen = new Set<string>();
          const allNvl = [...fromGlobal, ...fromCorp].filter((r: any) => {
            const id = String(r?._id || r?.iud || '');
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          nextOptions.nvlGeneracionCoporativoTenant = mapSelectOptions(allNvl, ['nombre', 'label']);
        }

        // Roles corporativos del tenantGlobal
        if (rolesCorpRes.status === 'fulfilled') {
          const rows: any[] = (rolesCorpRes.value as any)?.data ?? [];
          nextOptions.rolId = mapSelectOptions(rows, ['rol', 'label']);
        } else {
          console.warn('[TenantCorp] roles/corporativo falló:', (rolesCorpRes as any).reason);
        }

        // Catálogo tipo comprador corporativo
        if (catalogoCorpRes.status === 'fulfilled') {
          const rows: any[] = (catalogoCorpRes.value as any)?.data ?? [];
          const mapped = (Array.isArray(rows) ? rows : [])
            .map((r: any) => ({
              id: String(r?.iud || r?._id || ''),
              label: `${String(r?.tipo_comprador || '')} (${String(r?.sigla || '')})`,
            }))
            .filter((r: any) => r.id);
          nextOptions.catalogoTipoComprador = mapped;
          // alias para el campo tipoComprador en el form de crear tenant
          nextOptions.tipoComprador = mapped;
        }

        // Perfil corporativo — endpoint retorna { ok, perfil: {...} } (objeto singular)
        // o { ok, total, perfiles: [...] } dependiendo del controller registrado
        if (perfilCorpRes.status === 'fulfilled') {
          const payload = perfilCorpRes.value as any;
          let rows: any[];
          if (Array.isArray(payload?.perfiles)) {
            rows = payload.perfiles;
          } else if (Array.isArray(payload?.data)) {
            rows = payload.data;
          } else if (payload?.perfil && typeof payload.perfil === 'object') {
            rows = [payload.perfil];
          } else if (Array.isArray(payload)) {
            rows = payload;
          } else {
            rows = [];
          }
          nextOptions.coporativo = mapSelectOptions(rows, ['razon_social', 'titulo', 'label']);
        } else {
          console.warn('[TenantCorp] perfil/publico falló:', (perfilCorpRes as any).reason);
        }

        // Tenant corporativos existentes (para herencia)
        if (tenantsCorpRes.status === 'fulfilled') {
          const payload = tenantsCorpRes.value as any;
          const rows: any[] = Array.isArray(payload?.data) ? payload.data : [];
          nextOptions.tenantCorporativoId = rows
            .map((r: any) => {
              const id = String(r?._id || r?.iud || '').trim();
              if (!id) return null;
              const corp = r?.coporativo;
              const nvl = r?.nvlGeneracionCoporativoTenant;
              const corpLabel = String(corp?.razon_social || corp?.titulo || '').trim();
              const nvlLabel = String(nvl?.nombre || '').trim();
              const label = corpLabel
                ? nvlLabel ? `${corpLabel} — ${nvlLabel}` : corpLabel
                : id;
              return { id, label };
            })
            .filter(Boolean) as GenericSelectOption[];
        }

        setSelectOptions(nextOptions);
      } catch (error: any) {
        toast.error(String(error?.message || 'No se pudieron cargar los selects corporativos'));
      } finally {
        setLoadingSelects(false);
      }
    };

    void hydrateSelects();
  }, []);

  const getField = (endpointId: string, name: string): string => fieldValues?.[endpointId]?.[name] ?? '';
  const setField = (endpointId: string, name: string, value: string): void => {
    setFieldValues((prev) => ({
      ...prev,
      [endpointId]: { ...(prev[endpointId] || {}), [name]: value },
    }));
  };

  const handleRun = async (endpoint: EndpointSpec): Promise<void> => {
    try {
      setLoading((prev) => ({ ...prev, [endpoint.id]: true }));
      const { path, body, headers } = buildTenantCorporativoRequest(endpoint, fieldValues[endpoint.id] ?? {});
      const hasBody = endpoint.method !== 'GET' && endpoint.method !== 'DELETE';
      const response = await getApi(path, endpoint, headers, hasBody, body);
      setResult((prev) => ({ ...prev, [endpoint.id]: JSON.stringify(response, null, 2) }));
      toast.success(`${endpoint.title} ejecutado`);
    } catch (error: any) {
      const msg = String(error?.message || 'Error ejecutando endpoint');
      setResult((prev) => ({ ...prev, [endpoint.id]: msg }));
      toast.error(msg);
    } finally {
      setLoading((prev) => ({ ...prev, [endpoint.id]: false }));
    }
  };

  const handleClean = (endpointId: string): void => {
    setFieldValues((prev) => ({ ...prev, [endpointId]: {} }));
    setResult((prev) => ({ ...prev, [endpointId]: '' }));
  };

  const getOptionsForField = (fieldName: string): GenericSelectOption[] => selectOptions[fieldName] || [];

  return {
    endpointModal,
    setEndpointModal,
    result,
    loading,
    search,
    setSearch,
    loadingSelects,
    catalogItems,
    catalogItemsLoaded,
    catalogSeedRunning,
    handleCatalogSeedDefaults,
    loadCatalogItems,
    endpointGroups,
    getField,
    setField,
    handleRun,
    handleClean,
    getOptionsForField,
  };
}
