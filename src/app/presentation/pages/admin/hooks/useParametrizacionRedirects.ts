import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  guardarBrandingPrivadoConRespuesta,
  obtenerBrandingPrivado,
  type BrandingConfig,
  type BrandingScopeParams,
} from '@/app/services/brandingWidget';
import { getRouteCatalog, type RouteCatalogItem } from '@/app/services/routeService';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import { adminEntityId } from '@/app/utils/adminEntityId';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import {
  EMPTY_FORM,
  GLOBAL_SCOPE_VALUE,
  REDIRECT_FIELDS,
  construirOpcionesScope,
  construirPayloadRedirects,
  hidratarFormularioRedirects,
  idRutaSeguridadPorPath,
  opcionesDePath,
  pathsDeCatalogo,
  vincularRedirectsConCatalogo,
  type RedirectEntryState,
  type RedirectFormState,
  type RedirectKey,
  type ScopeOption,
} from '@/app/services/admin/redirectsFormService';

/**
 * Estado y acciones de la parametrización de redirects: carga por alcance, edición, guardado
 * transaccional y sincronización de ids de rutasSeguridad.
 * @returns Datos del formulario y manejadores para la vista.
 */
export function useParametrizacionRedirects() {
  const { user } = useAuth();
  const tenantScope = user?.auth?.tenantScope || {};
  const actorTenantSuperAdminId = String(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId || '').trim();
  const isTenantSuperAdmin = Boolean(actorTenantSuperAdminId);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [branding, setBranding] = useState<BrandingConfig | null>(null);
  const [form, setForm] = useState<RedirectFormState>(EMPTY_FORM);
  const [routeCatalog, setRouteCatalog] = useState<RouteCatalogItem[]>([]);
  const [scopeOptions, setScopeOptions] = useState<ScopeOption[]>([{ value: GLOBAL_SCOPE_VALUE, label: 'Global del sistema' }]);
  const [selectedScopeValue, setSelectedScopeValue] = useState<string>(GLOBAL_SCOPE_VALUE);

  const getBrandingScopeParams = (): BrandingScopeParams => ({
    tenantGlobalId: selectedScopeValue !== GLOBAL_SCOPE_VALUE
      ? adminEntityId(selectedScopeValue)
      : undefined,
  });

  /** Lee branding, rutas y alcances; quien la invoque decide si marca `loading` antes. */
  const leerDatos = (): Promise<void> => Promise.all([
    obtenerBrandingPrivado(getBrandingScopeParams()),
    getRouteCatalog(),
    isTenantSuperAdmin ? getJerarquiaUsuarios() : Promise.resolve(null),
  ])
    .then(([brandingData, catalog, jerarquia]) => {
      setScopeOptions(construirOpcionesScope(jerarquia?.tenantsGlobales || []));
      setBranding(brandingData || {});
      setRouteCatalog(Array.isArray(catalog) ? catalog : []);
      setForm(hidratarFormularioRedirects(brandingData || {}));
    })
    .catch((error) => {
      console.error(error);
      toast.error('No se pudo cargar la parametrizacion de redirects.');
    })
    .finally(() => { setLoading(false); });

  /** Recarga marcando `loading` (acciones). */
  const loadData = (): Promise<void> => {
    setLoading(true);
    return leerDatos();
  };

  // Al cambiar el alcance elegido: marca la carga durante el render (`loading` ya nace en true al montar).
  useAjustarAlCambiar([selectedScopeValue], () => setLoading(true));
  useEffect(() => {
    void leerDatos();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- se recarga solo al cambiar el alcance elegido; leerDatos se recrea en cada render
  }, [selectedScopeValue]);

  const routePaths = pathsDeCatalogo(routeCatalog);

  /** Cambia el alcance a parametrizar y lo informa. */
  const seleccionarScope = (value: string): void => {
    setSelectedScopeValue(value);
    const label = scopeOptions.find((o) => o.value === value)?.label || value;
    toast.info(`Scope seleccionado: ${label}.`);
  };

  const updateField = (key: RedirectKey, patch: Partial<RedirectEntryState>): void => {
    setForm((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    if (typeof patch.enabled === 'boolean') {
      const label = REDIRECT_FIELDS.find((f) => f.key === key)?.label || key;
      toast.info(`${label} ${patch.enabled ? 'activado' : 'desactivado'}.`);
    }
  };

  /** Cambia el path de un redirect y lo vincula con su rutaSeguridad. */
  const seleccionarPath = (key: RedirectKey, value: string): void =>
    updateField(key, { path: value, rutaSeguridadId: idRutaSeguridadPorPath(routeCatalog, value) });

  const handleSave = async (formData: RedirectFormState = form): Promise<void> => {
    if (!branding) return;

    try {
      setSaving(true);
      const payload = construirPayloadRedirects(branding, formData);

      const result = await guardarBrandingPrivadoConRespuesta(payload, getBrandingScopeParams());
      if (!result.branding) {
        throw new Error('El backend no retorno la configuracion guardada.');
      }

      setBranding(result.branding);
      setForm(hidratarFormularioRedirects(result.branding));
      const txEstado = String(result.transaccion?.estado || 'commit').toUpperCase();
      const txSession = result.transaccion?.conSession ? 'con session' : 'sin session reportada';
      toast.success(`${result.msg || 'Redirects gobernados actualizados.'} Transaccion ${txEstado} (${txSession}).`);
    } catch (error) {
      console.error(error);
      toast.error(`Transaccion fallida: ${error instanceof Error ? error.message : 'No se pudo guardar la configuracion.'}`);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Re-vincula los redirects con su rutaSeguridadId vigente (documentos legacy o rutas recreadas)
   * y persiste; el backend re-valida existencia en la transacción.
   */
  const handleSincronizarIds = async (): Promise<void> => {
    const { synced, vinculados, faltantes } = vincularRedirectsConCatalogo(form, routeCatalog);

    if (faltantes.length > 0) {
      toast.error(`Sin rutaSeguridad activa para: ${faltantes.join(', ')}. Corrige esos paths antes de sincronizar.`);
      return;
    }

    setForm(synced);
    toast.info(`${vinculados} redirect(s) re-vinculados al id de rutasSeguridad. Guardando...`);
    await handleSave(synced);
  };

  return {
    isTenantSuperAdmin, loading, saving, form, scopeOptions, selectedScopeValue, seleccionarScope,
    updateField, seleccionarPath,
    opcionesDeCampo: (key: RedirectKey) => opcionesDePath(form[key].path, routePaths),
    loadData, handleSave, handleSincronizarIds,
  };
}
