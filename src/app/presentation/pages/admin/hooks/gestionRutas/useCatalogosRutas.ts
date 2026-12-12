import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { getAllRoutes, getTiposNodoRuta, getTiposNodoRutaOpciones, getAccessTypes, type Route, type CreateRouteDto, type TipoNodoRuta, type AccessTypeOption } from '@/app/services/routesService';
import { type GestionRutasToolbarDraft } from '@/app/presentation/pages/admin/components/GestionRutasToolbarParametrizacion';
import { GestionRutasToolbarPolicy } from '../gestionRutasTipos';
import type { Dispatch, SetStateAction } from 'react';

type Opciones = {
  loadCounterRouteIndex: () => Promise<unknown>;
  setFormData: Dispatch<SetStateAction<CreateRouteDto>>;
};

/** Rutas, tipos de nodo, tipos de acceso y política de toolbar, con sus consultas. */
export function useCatalogosRutas({ loadCounterRouteIndex, setFormData }: Opciones) {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [nodeTypes, setNodeTypes] = useState<TipoNodoRuta[]>([]);
  const [subFormCodeOptions, setSubFormCodeOptions] = useState<TipoNodoRuta[]>([]);
  const [accessTypes, setAccessTypes] = useState<AccessTypeOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [toolbarPolicy, setToolbarPolicy] = useState<GestionRutasToolbarPolicy | null>(null);
  const [toolbarDraft, setToolbarDraft] = useState<GestionRutasToolbarDraft | null>(null);
  const [routesActorTipo, setRoutesActorTipo] = useState<string>('UNKNOWN');
  const [routesSourceCollection, setRoutesSourceCollection] = useState<string>('');

  const routesScopeSummary = useMemo(() => {
    const actor = String(routesActorTipo || '').trim().toUpperCase();
    const source = String(routesSourceCollection || '').trim();
    if (actor === 'SUPERADMIN') {
      return 'Scope activo: tenantSuperAdmin. El datatable se renderiza desde rutasSeguridad.';
    }
    if (actor === 'GLOBAL') {
      return `Scope activo: tenantGlobal. El datatable se renderiza por herenciaGlobal${source ? ` (${source})` : ''}.`;
    }
    if (actor === 'CORPORATIVO') {
      return `Scope activo: tenantCorporativo. El datatable se renderiza por herenciaCorporativa${source ? ` (${source})` : ''}.`;
    }
    if (source) {
      return `Fuente de rutas actual: ${source}.`;
    }
    return '';
  }, [routesActorTipo, routesSourceCollection]);

  /**
   * Consulta las rutas y su política de toolbar.
   * @param silencioso Recarga en vivo: sin indicador de carga ni avisos, y sin descartar el borrador de toolbar.
   */
  const loadRoutes = async ({ silencioso = false }: { silencioso?: boolean } = {}): Promise<void> => {
    try {
      if (!silencioso) setLoading(true);
      const response = await getAllRoutes();
      if (response.success) {
        setRoutes(Array.isArray(response.data) ? response.data : []);
        setRoutesActorTipo(String(response.actorTipo || 'UNKNOWN'));
        setRoutesSourceCollection(String(response.sourceCollection || ''));
        setToolbarPolicy(response.toolbarPolicy ?? null);
        if (!silencioso) setToolbarDraft(null);
        await loadCounterRouteIndex();
      } else if (!silencioso) {
        toast.error('Error loading routes');
      }
    } catch (error) {
      console.error('Error loading routes:', error);
      if (silencioso) return;
      setRoutesActorTipo('UNKNOWN');
      setRoutesSourceCollection('');
      setToolbarPolicy(null);
      setToolbarDraft(null);
      toast.error('Error loading routes');
    } finally {
      setLoading(false);
    }
  };

  const loadNodeTypes = async (): Promise<void> => {
    try {
      const response = await getTiposNodoRuta();
      if (response.success) {
        const items = Array.isArray(response.data) ? response.data : [];
        items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setNodeTypes(items);
      }
    } catch (error) {
      console.error('Error loading node types:', error);
    }
  };

  const loadSubFormCodeOptions = async (): Promise<void> => {
    try {
      const response = await getTiposNodoRutaOpciones(4);
      if (response.success) {
        setSubFormCodeOptions(Array.isArray(response.data) ? response.data : []);
      }
    } catch (error) {
      console.error('Error loading subform code options:', error);
      setSubFormCodeOptions([]);
    }
  };

  const loadAccessTypes = async (): Promise<void> => {
    try {
      const response = await getAccessTypes();
      if (response.success) {
        const items = Array.isArray(response.data) ? response.data : [];
        setAccessTypes(items);
        setFormData((prev) => ({
          ...prev,
          accessType: Array.isArray(prev.accessType)
            ? prev.accessType
            : (prev.accessType ? [String(prev.accessType)] : []),
        }));
      }
    } catch (error) {
      console.error('Error loading access types:', error);
    }
  };

  return {
    routes,
    nodeTypes,
    subFormCodeOptions,
    accessTypes,
    loading,
    toolbarPolicy,
    toolbarDraft,
    setToolbarDraft,
    routesActorTipo,
    routesScopeSummary,
    loadRoutes,
    loadNodeTypes,
    loadSubFormCodeOptions,
    loadAccessTypes,
  };
}
