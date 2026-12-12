import { useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { toast } from 'react-toastify';
import { getRouteCatalog, RouteCatalogItem } from '@/app/services/routeService';
import { useAuth } from '@/app/providers/AuthProvider';
import { createRouteMenuTag, deleteRouteMenuTag, getRouteMenuTags, RouteMenuTag, updateRoute, updateRouteMenuTag } from '@/app/services/routesService';
import { getJerarquiaUsuarios, getTenantsSuperAdmin, TenantGlobalInfo, TenantGlobalNode, TenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { getSeguridadRolesGlobales, getSeguridadRutasMenuTags, postSeguridadRutasMenuTagsSincronizarContadores, getSeguridadRutasFormulariosOpciones } from '@/app/services/admin/parametrizacionMenuService';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { MenuKey, SlotState, NavbarItemState, VisibilityModalState, FormularioRutaOption, MenuTagFormState, USER_MENU_SLOTS, EMPTY_TAG_FORM, normalizeCode } from './parametrizacionMenuTipos';

/** TenantGlobales enlazados a algún rol global activo, sin repetir. */
interface RolGlobalTenantRespuesta {
  nombre?: string;
  estado?: boolean;
  /** Tenant enlazado: objeto poblado o, si el backend lo colapsa, solo su id. */
  tenantGlobal?: string | { iud?: string; _id?: string; codigoJerarquia?: string } | null;
}

/** Respuesta del catálogo de roles globales (solo se lee la lista). */
interface RolesGlobalesRespuesta { rolesGlobales?: RolGlobalTenantRespuesta[] }

const tenantsDesdeRoles = (res: RolesGlobalesRespuesta | null | undefined): TenantGlobalInfo[] => {
  const roles: RolGlobalTenantRespuesta[] = Array.isArray(res?.rolesGlobales) ? res.rolesGlobales : [];
  const porTenant = new Map<string, TenantGlobalInfo>();
  roles.forEach((rol) => {
    if (rol?.estado === false || !rol?.tenantGlobal) return;
    const tg = rol.tenantGlobal;
    const tgObjeto = typeof tg === 'object' ? tg : null;
    const id = String(tgObjeto?.iud ?? tgObjeto?._id ?? tg ?? '').trim();
    if (!id || porTenant.has(id)) return;
    const codigo = tgObjeto ? String(tgObjeto.codigoJerarquia || '').trim() : '';
    const nombre = String(rol?.nombre || '').trim();
    porTenant.set(id, {
      iud: id,
      razon_social: [codigo, nombre].filter(Boolean).join(' · ') || id,
    } as TenantGlobalInfo);
  });
  return Array.from(porTenant.values());
};

/** TenantGlobales presentes en la jerarquía de usuarios. */
const tenantsDeJerarquia = (nodos: TenantGlobalNode[]): TenantGlobalInfo[] =>
  nodos
    .map((tg) => tg.tenantGlobal)
    .filter((tg): tg is TenantGlobalInfo => tg !== null);

/** Clasificación de rutas por tipo de acceso (funciones puras, fuera del hook para tener identidad estable). */
const getAccessTypeCodes = (route: RouteCatalogItem): string[] =>
  Array.isArray(route?.accessType)
    ? (route.accessType as Array<string | { accessType?: string }>)
        .map((item) => String(typeof item === 'string' ? item : item?.accessType || '').trim().toUpperCase())
        .filter(Boolean)
    : [];


const isHybridPublicRoute = (route: RouteCatalogItem): boolean => {
  const codes = getAccessTypeCodes(route);
  return codes.includes('PUBLIC') && codes.includes('PRIVATE');
};


const isPublicRoute = (route: RouteCatalogItem): boolean => getAccessTypeCodes(route).includes('PUBLIC');


const isPrivateRoute = (route: RouteCatalogItem): boolean => getAccessTypeCodes(route).includes('PRIVATE');

/**
 * Estado, efectos y acciones de ParametrizacionMenu. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionMenu() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);

  const [savingTag, setSavingTag] = useState(false);

  const [, setSlots] = useState<Record<MenuKey, SlotState>>({
    PANEL_ADMIN: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
    MI_MEMBRESIA: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
    MI_PERFIL: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
  });

  const [navbarItems, setNavbarItems] = useState<NavbarItemState[]>([]);

  const [visibilityModal, setVisibilityModal] = useState<VisibilityModalState>({ open: false });

  const [selectedVisibilityRouteId, setSelectedVisibilityRouteId] = useState<string>('');

  const [formularioRoutes, setFormularioRoutes] = useState<FormularioRutaOption[]>([]);

  const [routeCatalog, setRouteCatalog] = useState<RouteCatalogItem[]>([]);

  const [menuTags, setMenuTags] = useState<RouteMenuTag[]>([]);

  const [tagDeleteTarget, setTagDeleteTarget] = useState<RouteMenuTag | null>(null);

  const [tagDeleteBusy, setTagDeleteBusy] = useState(false);

  const [sincronizandoContadores, setSincronizandoContadores] = useState(false);

  const [tagForm, setTagForm] = useState<MenuTagFormState>(EMPTY_TAG_FORM);


  const [tenantsGlobales, setTenantsGlobales] = useState<TenantGlobalInfo[]>([]);

  const [jerarquiaGlobales, setJerarquiaGlobales] = useState<TenantGlobalNode[]>([]);

  const [superAdminTenants, setSuperAdminTenants] = useState<TenantSuperAdminOption[]>([]);


  const tenantScope = user?.auth?.tenantScope || {};

  const actorScope = {
    tenantSuperAdminId: String(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId || '').trim() || null,
    tenantGlobalId: String(user?.tenantGlobalId || tenantScope?.tenantGlobalId || '').trim() || null,
    tenantCorporativoId: String(user?.tenantCorporativoId || tenantScope?.tenantCorporativoId || '').trim() || null,
  };


  // Roles con acceso total — DIOS y DESAROLLADOR pueden no tener tenantSuperAdminId
  // en el rol si son cuentas de sistema, pero igual tienen permisos de SuperAdmin

  // SA puro = tenantSuperAdminId presente SIN tenantGlobalId propio
  // TG lleva ambos (el tenantSuperAdminId del SA que lo gestiona + su propio tenantGlobalId)
  // DIOS/DESAROLLADOR: sin tenant ids pero son SA por nombre de rol

  // Carga la jerarquía de tenants para cualquier admin que gestione tags
  useEffect(() => {
    if (actorScope.tenantCorporativoId) return; // corporativo ya tiene sus IDs fijos
    getJerarquiaUsuarios()
      .then(res => {
        const nodos: TenantGlobalNode[] = res?.tenantsGlobales ?? [];
        setJerarquiaGlobales(nodos);
        setTenantsGlobales(tenantsDeJerarquia(nodos));
      })
      .catch(() => {/* silencioso */});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- jerarquía cargada una vez al montar; el id corporativo del actor es fijo durante la sesión
  }, []);


  // El alcance TenantGlobal sale de los roles globales (colección rolesglobales, tipo TENANT_GLOBAL):
  // cada rol enlazado a un TG define el tenant al que se puede aplicar el tag.
  useEffect(() => {
    if (actorScope.tenantCorporativoId) return;
    let activo = true;
    getSeguridadRolesGlobales()
      .then((res) => {
        if (!activo) return;
        setTenantsGlobales(tenantsDesdeRoles(res));
      })
      .catch(() => {/* sin acceso al catálogo de roles globales: se conserva la lista por jerarquía */});
    return () => { activo = false; };
  }, [actorScope.tenantCorporativoId]);


  useEffect(() => {
    if (actorScope.tenantCorporativoId) return;
    getTenantsSuperAdmin(true)
      .then((res) => setSuperAdminTenants(Array.isArray(res?.tenants) ? res.tenants : []))
      .catch(() => setSuperAdminTenants([]));
  }, [actorScope.tenantCorporativoId]);

  const routeOptions = useMemo(
    () =>
      routeCatalog
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((route) => ({
          value: route.iud,
          label: `${route.name} - ${route.path}`,
        })),
    [routeCatalog]
  );


  // ── Datos para los 3 selectores de tenant ────────────────────────────────
  const allCorporativos = useMemo(() =>
    jerarquiaGlobales.flatMap(nodo =>
      (nodo.corporativos ?? []).map(c => ({
        iud: c.tenantCorporativo.iud,
        nombre: c.tenantCorporativo.razon_social ?? c.tenantCorporativo.titulo ?? c.tenantCorporativo.iud,
        parentGlobalId: nodo.tenantGlobal?.iud ?? null,
        parentGlobalNombre: nodo.tenantGlobal?.razon_social ?? nodo.tenantGlobal?.titulo ?? null,
      }))
    ),
    [jerarquiaGlobales]
  );


  const isFormularioRoute = (route: RouteCatalogItem): boolean => {
    const tipoCodigo = String(route.tipoNodoId?.codigo || route.tipoNodoId?.nombre || route.tipoNodo || '')
      .trim()
      .toUpperCase();

    return tipoCodigo === 'FORMULARIO' || route.formulariosConfig?.habilitado === true;
  };


  const rutasVisibilidadHibrida = useMemo(
    () => {
      const formularioIds = new Set(formularioRoutes.map((route) => route.iud));
      return routeCatalog
        .filter((route) => (formularioIds.size > 0 ? formularioIds.has(route.iud) : isFormularioRoute(route)))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    [routeCatalog, formularioRoutes]
  );


  const selectedVisibilityRoute =
    rutasVisibilidadHibrida.find((route) => route.iud === selectedVisibilityRouteId) || rutasVisibilidadHibrida[0] || null;


  // Rutas agrupadas por contexto de renderización
  const rutasSidebar = useMemo(
    () =>
      routeCatalog.filter(
        (r) =>
          r.mostrarEnSidebar === true &&
          isPrivateRoute(r)
      ),
    [routeCatalog]
  );


  const derivedScope = (() => {
    const s = tagForm.tagTenantSuperAdminIds.length > 0;
    const g = tagForm.tagTenantGlobalIds.length > 0;
    const c = !!tagForm.tagTenantCorporativoId;
    const multi = tagForm.tagTenantGlobalIds.length > 1;
    const saMulti = tagForm.tagTenantSuperAdminIds.length > 1;
    if (!s && !g && !c) return { label: 'General', variant: 'secondary' as const, desc: 'Visible para todos los usuarios.' };
    if (s && !g && !c) {
      return {
        label: 'Solo SuperAdmin',
        variant: 'outline' as const,
        desc: saMulti
          ? `Solo para los ${tagForm.tagTenantSuperAdminIds.length} SuperAdmins seleccionados.`
          : 'Solo para el SuperAdmin asignado.',
      };
    }
    if (s && g && !c) {
      return {
        label: 'Global + SuperAdmin',
        variant: 'outline' as const,
        desc: `Para ${multi ? 'varios Globals' : 'ese Global'} y ${saMulti ? 'varios SuperAdmins' : 'SuperAdmin'}. No corporativos.`,
      };
    }
    if (!s && g && c) return { label: 'Global + Corporativo', variant: 'outline' as const, desc: 'Para ese corporativo y su global.' };
    if (!s && g && !c) return { label: multi ? 'Multi-Global' : 'Solo Global', variant: 'outline' as const, desc: multi ? `Aplica a ${tagForm.tagTenantGlobalIds.length} TenantGlobales.` : 'Solo para ese TenantGlobal.' };
    return { label: 'Personalizado', variant: 'outline' as const, desc: 'Combinacion de tenants.' };
  })();


  const corporativosFiltrados = tagForm.tagTenantGlobalIds.length > 0
    ? allCorporativos.filter(c => tagForm.tagTenantGlobalIds.includes(c.parentGlobalId ?? ''))
    : allCorporativos;


  const refreshMenuTags = async () => {
    try {
      const listResponse = await getSeguridadRutasMenuTags();

      setMenuTags(Array.isArray(listResponse?.data) ? listResponse.data : []);
      window.dispatchEvent(new CustomEvent('user-menu-tags-updated'));
    } catch (error) {
      console.error('Error al refrescar tags:', error);
    }
  };


  const handleSincronizarCounterTags = async () => {
    setSincronizandoContadores(true);
    try {
      const response = await postSeguridadRutasMenuTagsSincronizarContadores();
      const creados = Number(response?.creados ?? 0);
      const eliminados = Number(response?.eliminados ?? 0);
      toast.success(
        response?.message
          || `Sincronizacion completada: ${creados} contador(es) creado(s), ${eliminados} huerfano(s) eliminado(s).`
      );
      await refreshMenuTags();
    } catch (error: unknown) {
      console.error('Error al sincronizar counterTags:', error);
      toast.error((error as Error)?.message || 'No se pudo sincronizar los counterTags.');
    } finally {
      setSincronizandoContadores(false);
    }
  };


  /**
   * Consulta el catálogo de rutas, los tags y los formularios.
   * @param silencioso Recarga en vivo: sin indicador de carga ni avisos, conservando los slots editados.
   */
  const loadCatalog = async ({ silencioso = false }: { silencioso?: boolean } = {}) => {
    if (!silencioso) setLoading(true);
    try {
      const [catalog, menuTagsResponse, formulariosResponse] = await Promise.all([
        getRouteCatalog(),
        getRouteMenuTags({ menuTipo: 'USER_DROPDOWN', soloActivos: false }),
        getSeguridadRutasFormulariosOpciones().catch(() => null),
      ]);

      setRouteCatalog(catalog);
      setMenuTags(Array.isArray(menuTagsResponse?.data) ? menuTagsResponse.data : []);
      window.dispatchEvent(new CustomEvent('user-menu-tags-updated'));
      setFormularioRoutes(
        Array.isArray(formulariosResponse?.data?.rutasAcciones)
          ? formulariosResponse.data.rutasAcciones
              .map((route: Record<string, unknown>) => ({
                iud: String(route?.iud || '').trim(),
                name: String(route?.name || '').trim(),
                path: String(route?.path || '').trim(),
              }))
              .filter((route: FormularioRutaOption) => route.iud)
          : []
      );

      setSlots((previos) => {
        const nextSlots = { ...previos };
        for (const slot of USER_MENU_SLOTS) {
          const route = catalog.find((r) => r.tiquetaNavb === slot.key) ?? null;
          const actual = previos[slot.key];
          // En vivo, un slot con cambios sin guardar conserva lo escrito.
          const editado = silencioso && actual.route !== null && (
            actual.enabled !== (actual.route.mostrarEnMenuUsuario === true)
            || actual.label !== (actual.route.menuUsuarioLabel ?? '')
            || actual.order !== (actual.route.menuUsuarioOrder ?? 0)
          );
          nextSlots[slot.key] = editado ? { ...actual, route } : {
            route,
            enabled: route?.mostrarEnMenuUsuario === true,
            label: route?.menuUsuarioLabel ?? '',
            order: route?.menuUsuarioOrder ?? 0,
            saving: false,
            saved: false,
          };
        }
        return nextSlots;
      });

      const nextNavbarItems = catalog
        .filter((r) => {
          if (!isPublicRoute(r)) return false;
          if (r.mostrarEnSidebar === true && !isHybridPublicRoute(r)) return false;
          return r.mostrarEnNavbarPublico !== undefined;
        })
        .map((r) => ({ route: r, enabled: r.mostrarEnNavbarPublico === true, saving: false }));
      setNavbarItems(nextNavbarItems);
    } catch (error) {
      console.error(error);
      if (!silencioso) toast.error('No se pudo cargar la parametrizacion del menu.');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    loadCatalog();
  }, []);

  /** Repite en silencio las consultas de alcance (jerarquía, roles globales y SuperAdmins). */
  const refrescarAlcance = async () => {
    if (actorScope.tenantCorporativoId) return;
    const [jerarquia, roles, superAdmins] = await Promise.allSettled([
      getJerarquiaUsuarios(),
      getSeguridadRolesGlobales(),
      getTenantsSuperAdmin(true),
    ]);
    const nodos: TenantGlobalNode[] | null = jerarquia.status === 'fulfilled' ? jerarquia.value?.tenantsGlobales ?? [] : null;
    if (nodos) setJerarquiaGlobales(nodos);
    if (roles.status === 'fulfilled') setTenantsGlobales(tenantsDesdeRoles(roles.value));
    else if (nodos) setTenantsGlobales(tenantsDeJerarquia(nodos));
    if (superAdmins.status === 'fulfilled') {
      setSuperAdminTenants(Array.isArray(superAdmins.value?.tenants) ? superAdmins.value.tenants : []);
    }
  };

  // Rutas, tags o jerarquía cambiados en otra sesión; el formulario de tag es un borrador aparte y no se toca.
  useGobernanzaRealtime(async () => {
    await Promise.all([loadCatalog({ silencioso: true }), refrescarAlcance()]);
  });


  // La ruta elegida debe existir entre las de visibilidad híbrida; si no, se toma la primera (o ninguna).
  useAjustarAlCambiar([rutasVisibilidadHibrida, selectedVisibilityRouteId], () => {
    if (rutasVisibilidadHibrida.length === 0) {
      if (selectedVisibilityRouteId) setSelectedVisibilityRouteId('');
      return;
    }

    const exists = rutasVisibilidadHibrida.some((route) => route.iud === selectedVisibilityRouteId);
    if (!exists) {
      setSelectedVisibilityRouteId(rutasVisibilidadHibrida[0].iud);
    }
  }, { incluirMontaje: true });


  const resetTagForm = () => {
    setTagForm(EMPTY_TAG_FORM);
  };


  const populateTagForm = (tag: RouteMenuTag) => {
    const rawSaIds: string[] = Array.isArray((tag as RouteMenuTag).tenantSuperAdminIds) && (tag as RouteMenuTag).tenantSuperAdminIds!.length > 0
      ? ((tag as RouteMenuTag).tenantSuperAdminIds as string[])
      : Array.isArray(tag.scope?.tenantSuperAdminIds) && (tag.scope as { tenantSuperAdminIds?: string[] }).tenantSuperAdminIds!.length > 0
        ? (tag.scope as { tenantSuperAdminIds: string[] }).tenantSuperAdminIds
        : (tag.tenantSuperAdminId || tag.scope?.tenantSuperAdminId)
          ? [String(tag.tenantSuperAdminId || tag.scope?.tenantSuperAdminId)]
          : [];
    const tCorp = tag.tenantCorporativoId || tag.scope?.tenantCorporativoId || null;
    // Prioridad: tenantGlobalIds array > scope.tenantGlobalIds > tenantGlobalId fallback
    const rawGlobalIds: string[] = Array.isArray(tag.tenantGlobalIds) && tag.tenantGlobalIds.length > 0
      ? tag.tenantGlobalIds
      : Array.isArray(tag.scope?.tenantGlobalIds) && tag.scope.tenantGlobalIds.length > 0
        ? tag.scope.tenantGlobalIds
        : (tag.tenantGlobalId || tag.scope?.tenantGlobalId)
          ? [String(tag.tenantGlobalId || tag.scope?.tenantGlobalId)]
          : [];
    setTagForm({
      id: tag.iud,
      nombreTag: tag.nombreTag || '',
      codigo: tag.codigo || '',
      descripcion: tag.descripcion || '',
      rutaId: tag.ruta?.iud || tag.rutaId || '',
      label: tag.label || '',
      iconKey: tag.iconKey || 'USER',
      order: String(tag.order ?? 0),
      estado: tag.estado !== false,
      tagTenantSuperAdminIds: rawSaIds.filter(Boolean),
      tagTenantGlobalIds: rawGlobalIds.filter(Boolean) as string[],
      tagTenantCorporativoId: tCorp,
      permitirSinTenant: tag.permitirSinTenant === true,
    });
  };


  const saveNavbarItem = async (index: number, enabled: boolean) => {
    const item = navbarItems[index];
    if (!item) return;
    if (enabled && !isPublicRoute(item.route)) {
      toast.error('Para activar navbar publico la ruta debe tener access PUBLIC.');
      return;
    }
    if (enabled && item.route.mostrarEnSidebar === true && !isHybridPublicRoute(item.route)) {
      toast.error('Solo las rutas HYBRID pueden quedar activas a la vez en navbar publico y sidebar.');
      return;
    }
    setNavbarItems((prev) =>
      prev.map((it, i) => (i === index ? { ...it, enabled, saving: true } : it))
    );
    try {
      await updateRoute(item.route.iud, { mostrarEnNavbarPublico: enabled });
      setRouteCatalog((prev) =>
        prev.map((route) =>
          route.iud === item.route.iud ? { ...route, mostrarEnNavbarPublico: enabled } : route
        )
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo guardar el navbar publico.');
    } finally {
      setNavbarItems((prev) =>
        prev.map((it, i) => (i === index ? { ...it, enabled, saving: false } : it))
      );
    }
  };


  const saveSidebarItem = async (routeIud: string, enabled: boolean) => {
    const item = routeCatalog.find((route) => route.iud === routeIud);
    if (!item) return;
    if (enabled && !isPrivateRoute(item)) {
      toast.error('Para activar sidebar privado la ruta debe tener access PRIVATE.');
      return;
    }
    if (enabled && item.mostrarEnNavbarPublico === true && !isHybridPublicRoute(item)) {
      toast.error('Solo las rutas HYBRID pueden quedar activas a la vez en navbar publico y sidebar.');
      return;
    }

    setRouteCatalog((prev) =>
      prev.map((route) =>
        route.iud === routeIud ? { ...route, mostrarEnSidebar: enabled } : route
      )
    );

    try {
      await updateRoute(routeIud, { mostrarEnSidebar: enabled });
    } catch (error) {
      console.error(error);
      setRouteCatalog((prev) =>
        prev.map((route) =>
          route.iud === routeIud ? { ...route, mostrarEnSidebar: item.mostrarEnSidebar === true } : route
        )
      );
      toast.error('No se pudo guardar el sidebar privado.');
    }
  };


  const handleTagSubmit = async () => {
    if (!tagForm.nombreTag.trim()) {
      toast.error('Debes ingresar el nombre del tag.');
      return;
    }
    if (!tagForm.label.trim()) {
      toast.error('Debes ingresar el label visible.');
      return;
    }
    if (!tagForm.rutaId) {
      toast.error('Debes seleccionar una ruta.');
      return;
    }

    setSavingTag(true);
    try {
      const tenantSuperAdminIds = tagForm.tagTenantSuperAdminIds.filter(Boolean);
      const tenantGlobalIds = tagForm.tagTenantGlobalIds.filter(Boolean);
      const tenantCorporativoId = tagForm.tagTenantCorporativoId || null;

      // Validación: corporativo requiere al menos un global
      if (tenantCorporativoId && tenantGlobalIds.length === 0) {
        toast.error('Debes seleccionar al menos un TenantGlobal si asignas un Corporativo.');
        setSavingTag(false);
        return;
      }

      const payload = {
        nombreTag: tagForm.nombreTag.trim(),
        codigo: normalizeCode(tagForm.codigo || tagForm.nombreTag || tagForm.label),
        descripcion: tagForm.descripcion.trim() || null,
        menuTipo: 'USER_DROPDOWN',
        rutaId: tagForm.rutaId,
        label: tagForm.label.trim(),
        iconKey: tagForm.iconKey,
        order: Number(tagForm.order || 0),
        estado: tagForm.estado,
        tenantSuperAdminIds,
        tenantGlobalIds,
        tenantCorporativoId,
        permitirSinTenant: tagForm.permitirSinTenant,
      };

      if (tagForm.id) {
        const res = await updateRouteMenuTag(tagForm.id, payload);
        if (res?.success === false) throw new Error(res?.message || 'Error al actualizar el tag.');
        // Actualizar el tag directamente en el estado local con los datos devueltos
        if (res?.data) {
          setMenuTags((prev) =>
            prev.map((t) => (t.iud === tagForm.id ? { ...t, ...res.data } : t))
          );
        }
        toast.success('Tag de menu actualizado.');
      } else {
        const res = await createRouteMenuTag(payload);
        if (res?.success === false) throw new Error(res?.message || 'Error al crear el tag.');
        toast.success('Tag de menu creado.');
      }

      resetTagForm();
      await refreshMenuTags();
    } catch (error: unknown) {
      console.error(error);
      toast.error((error as Error)?.message || 'No se pudo guardar el tag de menu.');
    } finally {
      setSavingTag(false);
    }
  };


  const handleDeleteTag = async (tagId: string) => {
    try {
      const res = await deleteRouteMenuTag(tagId);
      if (res?.success === false) throw new Error(res?.message || 'Error al eliminar.');
      toast.success('Tag eliminado.');
      if (tagForm.id === tagId) resetTagForm();
      await refreshMenuTags();
    } catch (error: unknown) {
      console.error(error);
      toast.error((error as Error)?.message || 'No se pudo eliminar el tag.');
    }
  };


  const confirmarEliminarTag = async (): Promise<void> => {
    if (!tagDeleteTarget) return;
    setTagDeleteBusy(true);
    try {
      await handleDeleteTag(tagDeleteTarget.iud);
      setTagDeleteTarget(null);
    } finally {
      setTagDeleteBusy(false);
    }
  };

  /** Activa o quita del navbar público la ruta elegida en el modal; avisa si no está en el catálogo público. */
  const cambiarNavbarDeRutaSeleccionada = (checked: boolean): void => {
    if (!selectedVisibilityRoute) return;
    const index = navbarItems.findIndex((item) => item.route.iud === selectedVisibilityRoute.iud);
    if (index >= 0) {
      void saveNavbarItem(index, checked);
    } else if (checked) {
      toast.error('Esta ruta no puede activarse en navbar publico con el catalogo actual.');
    }
  };

  return {
    actorScope,
    routeOptions,
    getAccessTypeCodes,
    isHybridPublicRoute,
    isPublicRoute,
    rutasVisibilidadHibrida,
    selectedVisibilityRoute,
    rutasSidebar,
    derivedScope,
    corporativosFiltrados,
    handleSincronizarCounterTags,
    loadCatalog,
    resetTagForm,
    populateTagForm,
    saveNavbarItem,
    cambiarNavbarDeRutaSeleccionada,
    saveSidebarItem,
    handleTagSubmit,
    confirmarEliminarTag,
    loading,
    savingTag,
    navbarItems,
    visibilityModal,
    setVisibilityModal,
    setSelectedVisibilityRouteId,
    menuTags,
    tagDeleteTarget,
    setTagDeleteTarget,
    tagDeleteBusy,
    sincronizandoContadores,
    tagForm,
    setTagForm,
    tenantsGlobales,
    superAdminTenants,
  };
}
