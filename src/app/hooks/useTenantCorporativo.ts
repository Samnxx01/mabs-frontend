import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getCorporativoListarCatalogoTenantCorporativo, postConfigPermisosCorporativoInicializarCatalogo, getCreacionUsuTenantGlobalSelects, getPermisosCorporativoListarNvlGlobal, getPermisosCorporativoListarNvlCorporativo, getCorporativoListarRolesTenantCorporativo, getConfiguracionListarCoporativoPerfilPublico, getConfigPermisosCorporativoListarTenant, getApi } from '@/app/services/admin/tenantCorporativoService';
import type { EndpointSpec, GenericSelectOption } from '@/app/types/admin/tenantCorporativo';
import { ENDPOINTS } from '@/app/config/admin/tenantCorporativoEndpoints';
import { mapSelectOptions, construirPeticionTenantCorporativo } from '@/app/services/admin/tenantCorporativoFormulario';

/** Fila de catálogo devuelta por los endpoints corporativos (solo los campos que este hook lee). */
interface FilaCatalogo {
  _id?: string;
  iud?: string;
  tenantCorporativo?: unknown;
  tipo_comprador?: string;
  sigla?: string;
  coporativo?: { razon_social?: string; titulo?: string } | null;
  nvlGeneracionCoporativoTenant?: { nombre?: string } | null;
}
/** Respuesta de listado con las filas en `data`. */
interface RespuestaFilas { data?: FilaCatalogo[] }
/** Perfil público: lista (`perfiles`/`data`) o un objeto singular (`perfil`). */
interface RespuestaPerfiles extends RespuestaFilas { perfiles?: FilaCatalogo[]; perfil?: FilaCatalogo }
/** Datos de `global/selects` que alimentan los combos del formulario. */
interface DatosSelectsGlobales {
  tiposTenant?: unknown[];
  ownerTypes?: unknown[];
  dominiosScope?: unknown;
  acciones?: unknown[];
  rolesMabs?: FilaCatalogo[];
}

/** Coordina catalogos, formularios y ejecucion de la consola; los componentes solo presentan su estado. */
export function useTenantCorporativo() {
  const [endpointModal, cambiarEndpointModal] = useState<EndpointSpec | null>(null);
  const activo = useRef(false), apertura = useRef(0), semillaEnCurso = useRef(false);
  const tokenDeRender = apertura.current;
  const ejecuciones = useRef(new Set<string>());
  const versiones = useRef(new Map<string, number>());
  const lecturaCatalogo = useRef(0);
  // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
  useEffect(() => { activo.current = true; const aperturaCierre = apertura; return () => { activo.current = false; ++aperturaCierre.current; }; }, []);
  const actual = (token: number) => activo.current && apertura.current === token;
  const setEndpointModal = (endpoint: EndpointSpec | null) => { ++apertura.current; cambiarEndpointModal(endpoint); };
  const [fieldValues, setFieldValues] = useState<Record<string, Record<string, string>>>({});
  const [result, setResult] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [selectOptions, setSelectOptions] = useState<Record<string, GenericSelectOption[]>>({});
  const [loadingSelects, setLoadingSelects] = useState(false);
  const [catalogItems, setCatalogItems] = useState<{ iud: string; tipo_comprador: string; sigla: string; esDefault: boolean }[]>([]);
  const [catalogItemsLoaded, setCatalogItemsLoaded] = useState(false);
  const [catalogSeedRunning, setCatalogSeedRunning] = useState(false);

  // Cada incremento repite la consulta de los selects sin indicador de carga (recarga en vivo).
  const [revisionSelects, setRevisionSelects] = useState(0);

  /** Pide el catálogo sin invalidar antes la marca de carga. */
  const leerCatalogItems = (token = apertura.current, silencioso = false): Promise<void> => {
    const solicitud = ++lecturaCatalogo.current;
    const vigente = () => actual(token) && solicitud === lecturaCatalogo.current;
    return getCorporativoListarCatalogoTenantCorporativo()
      .then((res) => {
        if (!vigente()) return;
        setCatalogItems(Array.isArray(res?.data) ? res.data : []);
        setCatalogItemsLoaded(true);
      })
      .catch(() => {
        // El fallo no se marca como carga completa; reabrir permite reintentar.
        if (!silencioso && vigente()) { setCatalogItems([]); setCatalogItemsLoaded(false); }
      });
  };

  const loadCatalogItems = async (token = apertura.current, silencioso = false) => {
    if (!silencioso && actual(token)) setCatalogItemsLoaded(false);
    await leerCatalogItems(token, silencioso);
  };

  const handleCatalogSeedDefaults = async () => {
    if (!actual(tokenDeRender) || semillaEnCurso.current) return;
    semillaEnCurso.current = true;
    const token = apertura.current;
    setCatalogSeedRunning(true);
    try {
      const res = await postConfigPermisosCorporativoInicializarCatalogo();
      if (!actual(token)) return;
      if (res?.sembrados?.length) {
        toast.success(`${res.sembrados.length} catálogo(s) por defecto creados`);
      } else {
        toast.info(res?.msg || 'Los catálogos por defecto ya existen');
      }
      await loadCatalogItems(token);
    } catch (err: unknown) {
      if (actual(token)) toast.error((err as { message?: string } | null)?.message || 'Error al inicializar');
    } finally {
      semillaEnCurso.current = false;
      if (activo.current) setCatalogSeedRunning(false);
    }
  };

  // Al abrir el modal del catálogo se invalida la marca de carga durante el render; el efecto solo relee.
  const [modalPrevio, setModalPrevio] = useState(endpointModal?.id);
  if (modalPrevio !== endpointModal?.id) {
    setModalPrevio(endpointModal?.id);
    if (endpointModal?.id === 'perm-corporativo-guardar-catalogo') setCatalogItemsLoaded(false);
  }
  useEffect(() => {
    if (endpointModal?.id === 'perm-corporativo-guardar-catalogo') void leerCatalogItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Solo se recarga al abrir el modal del catálogo; leerCatalogItems se recrea en cada render.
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
    let vigente = true;
    const enSilencio = revisionSelects > 0;
    const hydrateSelects = async () => {
      try {
        if (!enSilencio) setLoadingSelects(true);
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
        if (!vigente) return;

        const nextOptions: Record<string, GenericSelectOption[]> = {};

        if (globalSelectsRes.status === 'fulfilled') {
          const data = (globalSelectsRes.value as { data?: DatosSelectsGlobales } | null)?.data || {};
          nextOptions.tipo_tenant = mapSelectOptions(data.tiposTenant, ['label', 'tipo_acceso_apis']);
          nextOptions.ownerType = mapSelectOptions(data.ownerTypes, ['label', 'tipo_comprador']);
          nextOptions.apisDominios = mapSelectOptions(
            Array.isArray(data.dominiosScope) ? data.dominiosScope : [],
            ['label', 'dominio']
          );
          nextOptions.accionesUsu = mapSelectOptions(data.acciones, ['label', 'method']);
          nextOptions.rolesMabs = mapSelectOptions(
            Array.isArray(data.rolesMabs)
              ? data.rolesMabs.filter((row) => !row.tenantCorporativo)
              : [],
            ['label', 'rol']
          );
        } else {
          console.warn('[TenantCorp] global/selects falló:', globalSelectsRes.reason);
        }

        // Combinar nvl global (tenantCorporativo: null) + nvl corporativo para mostrar todos
        {
          const fromGlobal: FilaCatalogo[] = nvlGlobalRes.status === 'fulfilled'
            ? ((nvlGlobalRes.value as RespuestaFilas | null)?.data ?? [])
            : [];
          const fromCorp: FilaCatalogo[] = nvlCorpRes.status === 'fulfilled'
            ? ((nvlCorpRes.value as RespuestaFilas | null)?.data ?? [])
            : [];
          if (nvlGlobalRes.status === 'rejected') console.warn('[TenantCorp] nvl/global falló:', nvlGlobalRes.reason);
          if (nvlCorpRes.status === 'rejected') console.warn('[TenantCorp] nvl/corporativo falló:', nvlCorpRes.reason);
          const seen = new Set<string>();
          const allNvl = [...fromGlobal, ...fromCorp].filter((r) => {
            const id = String(r?._id || r?.iud || '');
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          nextOptions.nvlGeneracionCoporativoTenant = mapSelectOptions(allNvl, ['nombre', 'label']);
        }

        // Roles corporativos del tenantGlobal
        if (rolesCorpRes.status === 'fulfilled') {
          const rows: FilaCatalogo[] = (rolesCorpRes.value as RespuestaFilas | null)?.data ?? [];
          nextOptions.rolId = mapSelectOptions(rows, ['rol', 'label']);
        } else {
          console.warn('[TenantCorp] roles/corporativo falló:', rolesCorpRes.reason);
        }

        // Catálogo tipo comprador corporativo
        if (catalogoCorpRes.status === 'fulfilled') {
          const rows: FilaCatalogo[] = (catalogoCorpRes.value as RespuestaFilas | null)?.data ?? [];
          const mapped = (Array.isArray(rows) ? rows : [])
            .map((r) => ({
              id: String(r?.iud || r?._id || ''),
              label: `${String(r?.tipo_comprador || '')} (${String(r?.sigla || '')})`,
            }))
            .filter((r) => r.id);
          nextOptions.catalogoTipoComprador = mapped;
          // alias para el campo tipoComprador en el form de crear tenant
          nextOptions.tipoComprador = mapped;
        }

        // Perfil corporativo — endpoint retorna { ok, perfil: {...} } (objeto singular)
        // o { ok, total, perfiles: [...] } dependiendo del controller registrado
        if (perfilCorpRes.status === 'fulfilled') {
          const payload = perfilCorpRes.value as RespuestaPerfiles | null;
          let rows: FilaCatalogo[];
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
          console.warn('[TenantCorp] perfil/publico falló:', perfilCorpRes.reason);
        }

        // Tenant corporativos existentes (para herencia)
        if (tenantsCorpRes.status === 'fulfilled') {
          const payload = tenantsCorpRes.value as RespuestaFilas | null;
          const rows: FilaCatalogo[] = Array.isArray(payload?.data) ? payload.data : [];
          nextOptions.tenantCorporativoId = rows
            .map((r) => {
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

        // En vivo se mezcla: una consulta que falle no borra las opciones que ya se mostraban.
        setSelectOptions((previas) => (enSilencio ? { ...previas, ...nextOptions } : nextOptions));
      } catch (error: unknown) {
        if (vigente && !enSilencio) toast.error((error as { message?: string } | null)?.message || 'No se pudieron cargar los selects corporativos');
      } finally {
        if (vigente) setLoadingSelects(false);
      }
    };

    void hydrateSelects();
    return () => { vigente = false; };
  }, [revisionSelects]);

  /** Vuelve a pedir selects y catálogo sin indicadores de carga ni tocar los formularios. */
  const recargarEnSilencio = (): void => {
    setRevisionSelects((revision) => revision + 1);
    if (endpointModal?.id === 'perm-corporativo-guardar-catalogo') void loadCatalogItems(apertura.current, true);
  };

  const getField = (endpointId: string, name: string): string => fieldValues?.[endpointId]?.[name] ?? '';
  const setField = (endpointId: string, name: string, value: string): void => {
    setFieldValues((prev) => ({
      ...prev,
      [endpointId]: { ...(prev[endpointId] || {}), [name]: value },
    }));
  };

  

  const handleRun = async (endpoint: EndpointSpec): Promise<void> => {
    if (!actual(tokenDeRender) || endpointModal?.id !== endpoint.id || ejecuciones.current.has(endpoint.id)) return;
    const token = apertura.current, version = (versiones.current.get(endpoint.id) ?? 0) + 1;
    versiones.current.set(endpoint.id, version);
    ejecuciones.current.add(endpoint.id);
    const vigente = () => actual(token) && versiones.current.get(endpoint.id) === version;
    try {
      setLoading((prev) => ({ ...prev, [endpoint.id]: true }));
      const { path, body, headers } = construirPeticionTenantCorporativo(endpoint, getField);
      const hasBody = endpoint.method !== 'GET' && endpoint.method !== 'DELETE';
      const response = await getApi(path, endpoint, headers, hasBody, body);
      if (!vigente()) return;
      setResult((prev) => ({ ...prev, [endpoint.id]: JSON.stringify(response, null, 2) }));
      toast.success(`${endpoint.title} ejecutado`);
    } catch (error: unknown) {
      if (!vigente()) return;
      const msg = (error as { message?: string } | null)?.message || 'Error ejecutando endpoint';
      setResult((prev) => ({ ...prev, [endpoint.id]: msg }));
      toast.error(msg);
    } finally {
      ejecuciones.current.delete(endpoint.id);
      if (activo.current) setLoading((prev) => ({ ...prev, [endpoint.id]: false }));
    }
  };

  const handleClean = (endpointId: string): void => {
    // Limpiar el formulario invalida su resultado pendiente, sin cancelar una escritura ya enviada.
    versiones.current.set(endpointId, (versiones.current.get(endpointId) ?? 0) + 1);
    setFieldValues((prev) => ({ ...prev, [endpointId]: {} }));
    setResult((prev) => ({ ...prev, [endpointId]: '' }));
  };

  const getOptionsForField = (fieldName: string): GenericSelectOption[] => selectOptions[fieldName] || [];

  
  return { endpointModal, setEndpointModal, result, loading, search, setSearch, loadingSelects, catalogItems, catalogItemsLoaded, catalogSeedRunning, handleCatalogSeedDefaults, endpointGroups, getField, setField, handleRun, handleClean, getOptionsForField, recargarEnSilencio };
}
