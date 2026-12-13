import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { dominioAFormulario } from '../components/dominios/dominioFormulario';
import { getGlobalesJerarquiaRolesParametrizacionSecuencia, getTipoAccesoGlobalesJerarquiaRoles, getTipoAccesoGlobalesJerarquiaRoles2, getAccesoGlobalesJerarquiaRolesParametrizacion, getAccesoGlobalesJerarquiaRolesParametrizacion2, putAccesoGlobalesJerarquiaRolesParametrizacion, putTipoAccesoGlobalesJerarquiaRoles, deleteTipoAccesoGlobalesJerarquiaRoles, deleteAccesoGlobalesJerarquiaRolesEliminar, deleteGlobalesJerarquiaRolesParametrizacionDesactivar, deleteGlobalesJerarquiaRolesParametrizacionEliminar, getGlobalesJerarquiaRolesParametrizacionReintentos, putGlobalesJerarquiaRolesParametrizacionReintentos, getTipoAccesoGlobalesJerarquiaRoles3, postTipoAccesoGlobalesJerarquiaRoles, getAccesoGlobalesJerarquiaRolesParametrizacion3, postAccesoGlobalesJerarquiaRolesParametrizacion, getTipoAccesoGlobalesJerarquiaRoles4, getApi, getAccesoGlobalesJerarquiaRolesParametrizacion4, getAccesoGlobalesJerarquiaRolesParametrizacion5, patchSeguridadDominio, getApi2 } from '@/app/services/admin/parametrizacionCatologTenantService';
import { EndpointSection, EndpointSpec, NvlGlobalItem, NvlModalState, NvlListEditState, NvlSequenceState, EMPTY_NVL_MODAL, EMPTY_NVL_LIST_EDIT, ENDPOINT_VACIO, parseMaybeJson } from '../parametrizacionCatologTenantDatos';
import { useCatalogoTenant } from './useCatalogoTenant';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/** Respuesta de un endpoint ejecutado desde el catálogo: la forma varía por endpoint, por eso `data` es abierto. */
interface RespuestaEndpoint extends Record<string, unknown> {
  ok?: boolean;
  msg?: string;
  data?: Record<string, unknown> | Record<string, unknown>[];
}

/**
 * Estado, efectos y acciones de ParametrizacionCatologTenant. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionCatologTenant() {
  const { user } = useAuth();

  const catalogoEstado = useCatalogoTenant();
  const { secciones, endpoints } = catalogoEstado;

  const [selectedId, setSelectedId]   = useState<string>('');

  const [fieldValues, setFieldValues] = useState<Record<string, Record<string, string>>>({});

  const [result, setResult]           = useState<Record<string, string>>({});

  const [loading, setLoading]         = useState<Record<string, boolean>>({});

  const [search, setSearch]           = useState('');

  const [nvlModalOpen, setNvlModalOpen] = useState(false);

  const [nvlModalLoading, setNvlModalLoading] = useState(false);

  const [nvlModalSaving, setNvlModalSaving] = useState(false);

  const [nvlModalState, setNvlModalState] = useState<NvlModalState>(EMPTY_NVL_MODAL);

  const [nvlGlobales, setNvlGlobales] = useState<NvlGlobalItem[]>([]);

  const [nvlSequenceModalOpen, setNvlSequenceModalOpen] = useState(false);

  const [nvlSequenceLoading, setNvlSequenceLoading] = useState(false);

  const [nvlSequenceState, setNvlSequenceState] = useState<NvlSequenceState | null>(null);

  const [nvlSequenceActionId, setNvlSequenceActionId] = useState<string | null>(null);

  const [sequenceRowRefreshing, setSequenceRowRefreshing] = useState<string | null>(null);

  const [retryModalOpen, setRetryModalOpen] = useState(false);

  const [retryModalValue, setRetryModalValue] = useState('2');

  const [retryModalLoading, setRetryModalLoading] = useState(false);

  const [retryModalSaving, setRetryModalSaving] = useState(false);

  const [nvlGlobalListData, setNvlGlobalListData] = useState<NvlGlobalItem[]>([]);

  const [nvlGlobalListLoading, setNvlGlobalListLoading] = useState(false);

  const [nvlGlobalActionId, setNvlGlobalActionId] = useState<string | null>(null);

  const [nvlListEditOpen, setNvlListEditOpen] = useState(false);

  const [nvlListEditSaving, setNvlListEditSaving] = useState(false);

  const [nvlListEditState, setNvlListEditState] = useState<NvlListEditState>(EMPTY_NVL_LIST_EDIT);

  const [collapsed, setCollapsed]     = useState<Record<EndpointSection, boolean>>({});

  const [dominiosRevision, setDominiosRevision] = useState(0);


  const selectedEndpoint = endpoints.find((e) => e.id === selectedId) ?? endpoints[0] ?? ENDPOINT_VACIO;
  /** Formulario activo: los modales escriben en él, sin importar su código. */
  const formId = selectedEndpoint.id;
  const precargaNvl = selectedEndpoint.comportamiento?.alAbrir === 'precargar-nvl';

  const tenantScope = user?.auth?.tenantScope || {};

  const actorScope = {
    tenantSuperAdminId: String(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId || '').trim(),
    tenantGlobalId: String(user?.tenantGlobalId || tenantScope?.tenantGlobalId || '').trim(),
    tenantCorporativoId: String(user?.tenantCorporativoId || tenantScope?.tenantCorporativoId || '').trim(),
  };

  const canManageGlobalNvlState =
    Boolean(actorScope.tenantSuperAdminId) &&
    !actorScope.tenantGlobalId &&
    !actorScope.tenantCorporativoId;

  const esRestringido = (ep: EndpointSpec): boolean => ep.comportamiento?.restringido === 'SUPER_ADMIN_RAIZ';


  const filteredEndpoints = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return endpoints;
    return endpoints.filter((e) =>
      [e.title, e.path, e.description, e.method, e.section].join(' ').toLowerCase().includes(q)
    );
  }, [search, endpoints]);


  const endpointsBySection = useMemo(() =>
    Object.fromEntries(
      secciones.map((s) => [s.id, filteredEndpoints.filter((e) => e.section === s.id)])
    ) as Record<EndpointSection, EndpointSpec[]>,

  [filteredEndpoints, secciones]);

  const isSelectedEndpointBlocked =
    esRestringido(selectedEndpoint) && !canManageGlobalNvlState;


  // ── Fields ────────────────────────────────────────────────────
  const getField = (eid: string, name: string) => fieldValues?.[eid]?.[name] ?? '';

  const setField = (eid: string, name: string, value: string) => {
    setFieldValues((prev) => ({ ...prev, [eid]: { ...(prev[eid] || {}), [name]: value } }));
  };

  const currentRetryCount = getField(formId, '__retryCount') || String(nvlSequenceState?.retryLimit ?? 2);

  const handleClean = (eid: string) => {
    setFieldValues((prev) => ({ ...prev, [eid]: {} }));
    setResult((prev) => ({ ...prev, [eid]: '' }));
    toast.info('Formulario limpiado.');
  };


  const formatKeyFromText = (value: string): string =>
    String(value || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');


  const getSortedNvlGlobales = (items: NvlGlobalItem[]): NvlGlobalItem[] =>
    [...items].sort((a, b) => Number(a?.nvl ?? 0) - Number(b?.nvl ?? 0));


  const hydrateNvlModalFromParent = (eid: string, items: NvlGlobalItem[]): NvlModalState => {
    const currentNvl = getField(eid, 'nvl').trim();
    const currentNombre = getField(eid, 'nombre').trim();
    const currentDescripcion = getField(eid, 'descripcion').trim();
    const currentKey = getField(eid, 'generation_tenant').trim();

    const suggestedNvl = currentNvl || String(
      getSortedNvlGlobales(items).reduce((max, row) => Math.max(max, Number(row?.nvl ?? -1)), -1) + 1
    );
    const suggestedNombre = currentNombre || (suggestedNvl ? `NVL ${suggestedNvl}` : '');
    const suggestedKey = currentKey || formatKeyFromText(suggestedNombre || `TENANT-NVL-${suggestedNvl}`);

    return {
      nvl: suggestedNvl,
      generation_tenant: suggestedKey,
      nombre: currentNombre || suggestedNombre,
      descripcion: currentDescripcion || `Nivel global ${suggestedNvl}`,
    };
  };


  const syncNvlSequenceToForm = (sequence: NvlSequenceState, eid: string): void => {
    setFieldValues((prev) => ({
      ...prev,
      [eid]: {
        ...(prev[eid] || {}),
        orden: String(sequence?.next ?? ''),
      }
    }));
  };


  const fetchNvlSequenceState = (eid?: string): Promise<NvlSequenceState> => getGlobalesJerarquiaRolesParametrizacionSecuencia()
    .then((response) => {
      const data = response?.data ?? response;
      const normalized: NvlSequenceState = {
        key: String(data?.key || 'generacionglobalnvlrolesconfigs'),
        current: Number(data?.current || 0),
        next: Number(data?.next || 1),
        exists: Boolean(data?.exists),
        retryLimit: Number(data?.retryLimit || 2),
        totalRegistros: Number(data?.totalRegistros || 0),
        registros: Array.isArray(data?.registros) ? data.registros : [],
      };
      setNvlSequenceState(normalized);
      if (eid) {
        syncNvlSequenceToForm(normalized, eid);
      }
      return normalized;
    });


  /** Lee la lista global; quien la invoque decide si marca la carga antes. */
  const leerNvlGlobalList = (): Promise<NvlGlobalItem[]> => getTipoAccesoGlobalesJerarquiaRoles()
    .then((response) => {
      const rows = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];
      setNvlGlobalListData(rows);
      return rows;
    })
    .finally(() => { setNvlGlobalListLoading(false); });


  /** Recarga marcando la carga (acciones). */
  const fetchNvlGlobalList = (): Promise<NvlGlobalItem[]> => {
    setNvlGlobalListLoading(true);
    return leerNvlGlobalList();
  };


  const openNvlModal = async (eid: string): Promise<void> => {
    try {
      setNvlModalLoading(true);
      const [response] = await Promise.all([
        getTipoAccesoGlobalesJerarquiaRoles2(),
        getAccesoGlobalesJerarquiaRolesParametrizacion(),
        fetchNvlSequenceState(eid),
        /** Misma fuente que el select del formulario (contador ↔ catálogo). */
        fetchNvlGlobalList(),
      ]);
      const rows = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response)
          ? response
          : [];
      setNvlGlobales(rows);
      setNvlModalState(hydrateNvlModalFromParent(eid, rows));
      setNvlModalOpen(true);
    } catch (error) {
      console.error(error);
      toast.error('No se pudieron cargar los niveles globales para parametrizar el NVL.');
    } finally {
      setNvlModalLoading(false);
    }
  };


  const openNvlSequenceModal = async (eid: string): Promise<void> => {
    try {
      setNvlSequenceLoading(true);
      await fetchNvlSequenceState(precargaNvl ? eid : undefined);
      setNvlSequenceModalOpen(true);
    } catch (error) {
      console.error(error);
      toast.error('No se pudo consultar la secuencia de NVL registrados.');
    } finally {
      setNvlSequenceLoading(false);
    }
  };


  /** GET parametrizacion filtrando por nivel padre y refresca tabla de secuencia (validacion puntual por registro). */
  const validarRegistroSecuenciaIndividual = async (parentGlobalId?: string | null): Promise<void> => {
    const pid = String(parentGlobalId || '').trim();
    if (!pid) {
      toast.error('Este registro no tiene id del nivel padre para validarlo.');
      return;
    }
    setSequenceRowRefreshing(pid);
    try {
      await getAccesoGlobalesJerarquiaRolesParametrizacion2(pid);
      await fetchNvlSequenceState();
      toast.success('Parametrizacion del nivel revisada contra el backend.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo consultar este registro de parametrizacion.');
    } finally {
      setSequenceRowRefreshing(null);
    }
  };


  const handleUpdateSequenceConfig = async (item: NvlSequenceState['registros'][number]): Promise<void> => {
    const id = String(item?.iud || item?._id || '').trim();
    if (!id) {
      toast.error('No se encontro el id de la parametrizacion.');
      return;
    }
    try {
      setNvlSequenceActionId(id);
      await putAccesoGlobalesJerarquiaRolesParametrizacion(id, item);
      await fetchNvlSequenceState();
      toast.success('Parametrizacion actualizada correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo actualizar la parametrizacion del NVL.');
    } finally {
      setNvlSequenceActionId(null);
    }
  };


  const openNvlListEditModal = (item: NvlGlobalItem): void => {
    setNvlListEditState({
      id: String(item?.iud || item?._id || ''),
      nvl: String(item?.nvl ?? ''),
      generation_tenant: String(item?.generation_tenant ?? ''),
      nombre: String(item?.nombre ?? ''),
      descripcion: String(item?.descripcion ?? ''),
    });
    setNvlListEditOpen(true);
  };


  const handleSaveNvlListEdit = async (): Promise<void> => {
    if (!nvlListEditState.id) {
      toast.error('No se encontro el id del NVL global.');
      return;
    }
    try {
      setNvlListEditSaving(true);
      await putTipoAccesoGlobalesJerarquiaRoles(nvlListEditState);
      await fetchNvlGlobalList();
      setNvlListEditOpen(false);
      toast.success('Nivel global actualizado correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo actualizar el nivel global.');
    } finally {
      setNvlListEditSaving(false);
    }
  };


  const handleDeactivateNvlGlobal = async (item: NvlGlobalItem): Promise<void> => {
    const id = String(item?.iud || item?._id || '').trim();
    if (!id) {
      toast.error('No se encontro el id del NVL global.');
      return;
    }
    try {
      setNvlGlobalActionId(id);
      await deleteTipoAccesoGlobalesJerarquiaRoles(id);
      await fetchNvlGlobalList();
      await fetchNvlSequenceState().catch(() => undefined);
      toast.success('Nivel global desactivado correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo desactivar el nivel global.');
    } finally {
      setNvlGlobalActionId(null);
    }
  };


  const handleDeleteNvlGlobal = async (item: NvlGlobalItem): Promise<void> => {
    const id = String(item?.iud || item?._id || '').trim();
    if (!id) {
      toast.error('No se encontro el id del NVL global.');
      return;
    }
    try {
      setNvlGlobalActionId(id);
      await deleteAccesoGlobalesJerarquiaRolesEliminar(id);
      await fetchNvlGlobalList();
      await fetchNvlSequenceState().catch(() => undefined);
      toast.success('Nivel global eliminado correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo eliminar el nivel global.');
    } finally {
      setNvlGlobalActionId(null);
    }
  };


  const handleDeactivateSequenceConfig = async (item: NvlSequenceState['registros'][number]): Promise<void> => {
    const id = String(item?.iud || item?._id || '').trim();
    if (!id) {
      toast.error('No se encontro el id de la parametrizacion.');
      return;
    }
    try {
      setNvlSequenceActionId(id);
      await deleteGlobalesJerarquiaRolesParametrizacionDesactivar(id);
      await fetchNvlSequenceState();
      toast.success('Parametrizacion desactivada correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo desactivar la parametrizacion del NVL.');
    } finally {
      setNvlSequenceActionId(null);
    }
  };


  const handleDeleteSequenceConfig = async (item: NvlSequenceState['registros'][number]): Promise<void> => {
    const id = String(item?.iud || item?._id || '').trim();
    if (!id) {
      toast.error('No se encontro el id de la parametrizacion.');
      return;
    }
    try {
      setNvlSequenceActionId(id);
      await deleteGlobalesJerarquiaRolesParametrizacionEliminar(id);
      await fetchNvlSequenceState();
      toast.success('Parametrizacion eliminada correctamente.');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo eliminar la parametrizacion del NVL.');
    } finally {
      setNvlSequenceActionId(null);
    }
  };


  const openRetryModal = async (eid: string): Promise<void> => {
    try {
      setRetryModalLoading(true);
      const response = await getGlobalesJerarquiaRolesParametrizacionReintentos();
      const data = response?.data ?? response;
      const retryLimit = String(Number(data?.retryLimit || data?.currentRetryLimit || 2));
      setRetryModalValue(retryLimit);
      setFieldValues((prev) => ({
        ...prev,
        [eid]: {
          ...(prev[eid] || {}),
          __retryCount: retryLimit,
        }
      }));
      setRetryModalOpen(true);
    } catch (error) {
      console.error(error);
      toast.error('No se pudo cargar la configuracion de reintentos desde backend.');
    } finally {
      setRetryModalLoading(false);
    }
  };


  const applyRetryModalToParent = async (eid: string): Promise<void> => {
    const parsed = Math.max(1, Math.min(10, Number(retryModalValue || '2')));
    try {
      setRetryModalSaving(true);
      const response = await putGlobalesJerarquiaRolesParametrizacionReintentos(parsed);
      const data = response?.data ?? response;
      const resolvedRetryLimit = String(Number(data?.retryLimit || parsed));
      setFieldValues((prev) => ({
        ...prev,
        [eid]: {
          ...(prev[eid] || {}),
          __retryCount: resolvedRetryLimit,
        }
      }));
      setNvlSequenceState((prev) => prev ? {
        ...prev,
        retryLimit: Number(resolvedRetryLimit),
      } : prev);
      setRetryModalOpen(false);
      toast.success(`Reintentos parametrizados en backend: ${resolvedRetryLimit}.`);
    } catch (error) {
      console.error(error);
      toast.error('No se pudo guardar la configuracion de reintentos en backend.');
    } finally {
      setRetryModalSaving(false);
    }
  };


  // La precarga marca la carga durante el render, con las mismas entradas que el efecto.
  useAjustarAlCambiar([formId, precargaNvl], () => { if (precargaNvl) setNvlGlobalListLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!precargaNvl) return;

    void leerNvlGlobalList().catch((error) => {
      console.error(error);
    });
    void fetchNvlSequenceState(formId).catch((error) => {
      console.error(error);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- solo se precarga al cambiar el formulario o la bandera; leerNvlGlobalList/fetchNvlSequenceState se recrean en cada render y repetirían las peticiones
  }, [formId, precargaNvl]);


  const applyNvlModalToParent = (eid: string): void => {
    const generatedKey = formatKeyFromText(
      nvlModalState.generation_tenant || nvlModalState.nombre || `TENANT-NVL-${nvlModalState.nvl}`
    );
    const generatedNombre = String(nvlModalState.nombre || '').trim().toUpperCase();

    setFieldValues((prev) => ({
      ...prev,
      [eid]: {
        ...(prev[eid] || {}),
        nvl: nvlModalState.nvl.trim(),
        generation_tenant: generatedKey,
        nombre: generatedNombre,
        descripcion: nvlModalState.descripcion.trim(),
        __nvlModalReady: 'true',
      }
    }));

    setNvlModalOpen(false);
    toast.success('Parametrizacion NVL aplicada al formulario.');
  };


  const handleSaveNvlModal = async (): Promise<void> => {
    try {
      if (!canManageGlobalNvlState) {
        throw new Error('Solo el scope tenantSuperAdmin del JWT puede guardar la parametrizacion NVL global.');
      }
      setNvlModalSaving(true);

      const payload = {
        nvl: nvlModalState.nvl.trim(),
        generation_tenant: formatKeyFromText(
          nvlModalState.generation_tenant || nvlModalState.nombre || `TENANT-NVL-${nvlModalState.nvl}`
        ),
        nombre: String(nvlModalState.nombre || '').trim().toUpperCase() || null,
        descripcion: String(nvlModalState.descripcion || '').trim() || null,
      };

      if (!payload.nvl || !payload.generation_tenant) {
        throw new Error('Debes definir el numero de nivel y la clave interna antes de guardar.');
      }

      const parentLookup = await getTipoAccesoGlobalesJerarquiaRoles3(payload);
      const existingParents = Array.isArray(parentLookup?.data)
        ? parentLookup.data
        : Array.isArray(parentLookup)
          ? parentLookup
          : [];
      const existingParent = existingParents[0] ?? null;

      const parentResponse = existingParent
        ? {
            ok: true,
            msg: 'El catalogo NVL ya existia y se reutilizo para la parametrizacion.',
            data: existingParent,
          }
        : await postTipoAccesoGlobalesJerarquiaRoles(payload);

      const parentRecord = parentResponse?.data ?? existingParent ?? null;
      const parentId = String(parentRecord?._id || parentRecord?.iud || '').trim();

      /**
       * Sin fila en generacionglobalnvlrolesconfigs no hay secuencia en el contador:
       * el select del formulario cruza registros de parametrizacion/secuencia con el catalogo.
       * Igual que al ejecutar nvlg-crear: crear parametrizacion hija si aun no existe.
       */
      if (parentId) {
        const configLookup = await getAccesoGlobalesJerarquiaRolesParametrizacion3(parentId);
        const existingConfigs = Array.isArray(configLookup?.data)
          ? configLookup.data
          : Array.isArray(configLookup)
            ? configLookup
            : [];
        const existingConfig = existingConfigs[0] ?? null;
        const cid = String(existingConfig?._id || existingConfig?.iud || '').trim();
        const securityPlatform = String(getField(formId, 'securityPlatform') || '').trim() === 'true';
        if (!cid) {
          await postAccesoGlobalesJerarquiaRolesParametrizacion(parentId, securityPlatform);
        }
      }

      /** Catálogo + registros del contador (secuencia/reintentos): alimenta el select. */
      const catalogRows = await fetchNvlGlobalList();
      setNvlGlobales(catalogRows);
      const seqState = await fetchNvlSequenceState();

      let ordenForm = String(parentRecord?.orden ?? '');
      if (parentId && seqState.registros?.length) {
        const reg = seqState.registros.find(
          (x) => String(x.nvlGeneracionGlobal || '').trim() === parentId,
        );
        if (reg != null && reg.secuencia != null && String(reg.secuencia).trim() !== '') {
          ordenForm = String(reg.secuencia);
        }
      }

      setFieldValues((prev) => ({
        ...prev,
        [formId]: {
          ...(prev[formId] || {}),
          nvl: String(parentRecord?.nvl ?? payload.nvl),
          generation_tenant: String(parentRecord?.generation_tenant ?? payload.generation_tenant),
          nombre: String(parentRecord?.nombre ?? payload.nombre ?? ''),
          descripcion: String(parentRecord?.descripcion ?? payload.descripcion ?? ''),
          orden: ordenForm || String(prev[formId]?.orden ?? ''),
          __nvlModalReady: 'true',
        }
      }));

      setNvlModalState({
        nvl: String(parentRecord?.nvl ?? payload.nvl),
        generation_tenant: String(parentRecord?.generation_tenant ?? payload.generation_tenant),
        nombre: String(parentRecord?.nombre ?? payload.nombre ?? ''),
        descripcion: String(parentRecord?.descripcion ?? payload.descripcion ?? ''),
      });

      toast.success(parentResponse?.msg || 'Catalogo NVL guardado correctamente. Ya puedes ejecutar el formulario padre.');
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar la parametrizacion NVL.');
    } finally {
      setNvlModalSaving(false);
    }
  };


  // ── Execute ───────────────────────────────────────────────────
  const buildRequest = (ep: EndpointSpec) => {
    let resolvedPath = ep.path;
    const body: Record<string, unknown> = {};
    const headers: Record<string, string> = {};

    ep.fields.forEach((field) => {
      const rawValue = getField(ep.id, field.name);
      const value = rawValue.trim();
      if (field.required && !value) throw new Error(`Campo requerido: ${field.label}`);
      if (!value) return;
      if (field.pathParam) { resolvedPath = resolvedPath.replace(`:${field.name}`, encodeURIComponent(value)); return; }
      if (field.header)    { headers[field.name] = value; return; }
      if (field.type === 'boolean') { body[field.name] = value === 'true'; return; }
      if (field.type === 'number')  { body[field.name] = Number(value);    return; }
      if (field.type === 'json' || field.type === 'textarea') { body[field.name] = parseMaybeJson(value); return; }
      body[field.name] = value;
    });

    return { path: resolvedPath, body, headers };
  };


  const handleRun = async (ep: EndpointSpec): Promise<void> => {
    try {
      if (esRestringido(ep) && !canManageGlobalNvlState) {
        throw new Error('Solo el scope tenantSuperAdmin del JWT puede ejecutar esta accion sobre NVL global.');
      }
      setLoading((prev) => ({ ...prev, [ep.id]: true }));
      const { path, body, headers } = buildRequest(ep);
      const hasBody = ep.method !== 'GET' && ep.method !== 'DELETE';
      let response: RespuestaEndpoint | null | undefined;

      const comportamiento = ep.comportamiento ?? {};
      if (comportamiento.ejecutor === 'crear-nvl-global') {
        if (getField(ep.id, '__nvlModalReady') !== 'true') {
          throw new Error('Primero debes parametrizar el NVL desde el modal y luego ejecutar el formulario padre.');
        }

        const { securityPlatform, orden: _omitSeqForm, ...catalogBody } = body as Record<string, unknown>;
        const parentLookup = await getTipoAccesoGlobalesJerarquiaRoles4(catalogBody);
        const existingParents = Array.isArray(parentLookup?.data)
          ? parentLookup.data
          : Array.isArray(parentLookup)
            ? parentLookup
            : [];
        const existingParent = existingParents[0] ?? null;

        response = existingParent
          ? {
              ok: true,
              msg: 'El nivel global ya existia en el catalogo. Se reutilizo el registro padre.',
              data: existingParent,
            }
          : await getApi(path, ep, headers, hasBody, catalogBody, securityPlatform);

        const parentRecord = response?.data ?? existingParent ?? null;
        if (parentRecord?._id || parentRecord?.iud) {
          const parentId = String(parentRecord?._id || parentRecord?.iud || '');
          const configLookup = await getAccesoGlobalesJerarquiaRolesParametrizacion4(parentId);
          const existingConfigs = Array.isArray(configLookup?.data)
            ? configLookup.data
            : Array.isArray(configLookup)
              ? configLookup
              : [];
          const existingConfig = existingConfigs[0] ?? null;

          await getAccesoGlobalesJerarquiaRolesParametrizacion5(existingConfig, securityPlatform, parentId);
        }
      } else if (comportamiento.ejecutor === 'actualizar-dominio') {
        const respuestaDominio = await patchSeguridadDominio(getField, ep, body);
        response = respuestaDominio;
        if (respuestaDominio?.data) setFieldValues((prev) => ({ ...prev, [ep.id]: dominioAFormulario(respuestaDominio.data) }));
        setDominiosRevision((value) => value + 1);
      } else {
        response = await getApi2(path, ep, headers, hasBody, body);
      }

      if (comportamiento.vistaRespuesta === 'tabla-nvl-global') {
        const rows = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : [];
        setNvlGlobalListData(rows);
      }

      setResult((prev) => ({ ...prev, [ep.id]: '' }));

      if (comportamiento.alTerminar === 'refrescar-secuencia') {
        await fetchNvlSequenceState(comportamiento.alAbrir === 'precargar-nvl' ? ep.id : undefined).catch((error) => {
          console.error(error);
        });
      }

      let notifyMsg = `${ep.title} ejecutado correctamente.`;
      if (response && typeof response === 'object') {
        const r = response as Record<string, unknown>;
        if (typeof r.msg === 'string' && r.msg.trim()) notifyMsg = r.msg.trim();
      }
      toast.success(notifyMsg);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error al ejecutar el endpoint';
      setResult((prev) => ({ ...prev, [ep.id]: msg }));
      toast.error(msg);
    } finally {
      setLoading((prev) => ({ ...prev, [ep.id]: false }));
    }
  };


  const toggleSection = (s: EndpointSection) => setCollapsed((prev) => ({ ...prev, [s]: !prev[s] }));

  const isRunning = !!loading[selectedEndpoint.id];

  const resultText = result[selectedEndpoint.id] || '';

  const nvlCatalogoGuardado = getSortedNvlGlobales(nvlGlobales);

  return {
    ...catalogoEstado,
    selectedEndpoint,
    canManageGlobalNvlState,
    endpointsBySection,
    isSelectedEndpointBlocked,
    getField,
    setField,
    currentRetryCount,
    handleClean,
    formatKeyFromText,
    getSortedNvlGlobales,
    fetchNvlGlobalList,
    openNvlModal,
    openNvlSequenceModal,
    validarRegistroSecuenciaIndividual,
    handleUpdateSequenceConfig,
    openNvlListEditModal,
    handleSaveNvlListEdit,
    handleDeactivateNvlGlobal,
    handleDeleteNvlGlobal,
    handleDeactivateSequenceConfig,
    handleDeleteSequenceConfig,
    openRetryModal,
    applyRetryModalToParent,
    applyNvlModalToParent,
    handleSaveNvlModal,
    handleRun,
    toggleSection,
    isRunning,
    resultText,
    nvlCatalogoGuardado,
    setSelectedId,
    setFieldValues,
    setResult,
    loading,
    search,
    setSearch,
    nvlModalOpen,
    setNvlModalOpen,
    nvlModalLoading,
    nvlModalSaving,
    nvlModalState,
    setNvlModalState,
    nvlSequenceModalOpen,
    setNvlSequenceModalOpen,
    nvlSequenceLoading,
    nvlSequenceState,
    nvlSequenceActionId,
    sequenceRowRefreshing,
    retryModalOpen,
    setRetryModalOpen,
    retryModalValue,
    setRetryModalValue,
    retryModalLoading,
    retryModalSaving,
    nvlGlobalListData,
    nvlGlobalListLoading,
    nvlGlobalActionId,
    nvlListEditOpen,
    setNvlListEditOpen,
    nvlListEditSaving,
    nvlListEditState,
    setNvlListEditState,
    collapsed,
    dominiosRevision,
  };
}

/** Forma del ctx y acciones que devuelve `useParametrizacionCatologTenant` (la usan los componentes de sección). */
export type ParametrizacionCatologTenantEstado = ReturnType<typeof useParametrizacionCatologTenant>;
