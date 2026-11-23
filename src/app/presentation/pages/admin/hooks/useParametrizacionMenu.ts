import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { getRouteCatalog, RouteCatalogItem } from '@/app/services/routeService';
import { useAuth } from '@/app/providers/AuthProvider';
import { createRouteMenuTag, deleteRouteMenuTag, getRouteMenuTags, RouteMenuTag, updateRoute, updateRouteMenuTag } from '@/app/services/routesService';
import { getJerarquiaUsuarios, getTenantsSuperAdmin, TenantGlobalInfo, TenantGlobalNode, TenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { getSeguridadRolesGlobales, getSeguridadRutasMenuTags, postSeguridadRutasMenuTagsSincronizarContadores, getSeguridadRutasFormulariosOpciones } from '@/app/services/admin/parametrizacionMenuService';
import { MenuKey, SlotState, NavbarItemState, SidebarItemState, VisibilityModalState, FormularioRutaOption, MenuTagFormState, USER_MENU_SLOTS, EMPTY_TAG_FORM, normalizeCode } from './parametrizacionMenuTipos';

/**
 * Estado, efectos y acciones de ParametrizacionMenu. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionMenu() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);

  const [savingTag, setSavingTag] = useState(false);

  const [slots, setSlots] = useState<Record<MenuKey, SlotState>>({
    PANEL_ADMIN: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
    MI_MEMBRESIA: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
    MI_PERFIL: { route: null, enabled: false, label: '', order: 0, saving: false, saved: false },
  });

  const [navbarItems, setNavbarItems] = useState<NavbarItemState[]>([]);

  const [sidebarItems, setSidebarItems] = useState<SidebarItemState[]>([]);

  const [visibilityModal, setVisibilityModal] = useState<VisibilityModalState>({ open: false });

  const [selectedVisibilityRouteId, setSelectedVisibilityRouteId] = useState<string>('');

  const [formularioRoutes, setFormularioRoutes] = useState<FormularioRutaOption[]>([]);

  const [routeCatalog, setRouteCatalog] = useState<RouteCatalogItem[]>([]);

  const [menuTags, setMenuTags] = useState<RouteMenuTag[]>([]);

  const [tagDeleteTarget, setTagDeleteTarget] = useState<RouteMenuTag | null>(null);

  const [tagDeleteBusy, setTagDeleteBusy] = useState(false);

  const [savingAcciones, setSavingAcciones] = useState<Record<string, boolean>>({});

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
        const lista: TenantGlobalInfo[] = nodos
          .map((tg) => tg.tenantGlobal)
          .filter((tg): tg is TenantGlobalInfo => tg !== null);
        setTenantsGlobales(lista);
      })
      .catch(() => {/* silencioso */});
  }, []);


  // El alcance TenantGlobal sale de los roles globales (colección rolesglobales, tipo TENANT_GLOBAL):
  // cada rol enlazado a un TG define el tenant al que se puede aplicar el tag.
  useEffect(() => {
    if (actorScope.tenantCorporativoId) return;
    let activo = true;
    getSeguridadRolesGlobales()
      .then((res: any) => {
        if (!activo) return;
        const roles: any[] = Array.isArray(res?.rolesGlobales) ? res.rolesGlobales : [];
        const porTenant = new Map<string, TenantGlobalInfo>();
        roles.forEach((rol) => {
          if (rol?.estado === false || !rol?.tenantGlobal) return;
          const tg = rol.tenantGlobal;
          const id = String(tg?.iud ?? tg?._id ?? tg ?? '').trim();
          if (!id || porTenant.has(id)) return;
          const codigo = typeof tg === 'object' ? String(tg?.codigoJerarquia || '').trim() : '';
          const nombre = String(rol?.nombre || '').trim();
          porTenant.set(id, {
            iud: id,
            razon_social: [codigo, nombre].filter(Boolean).join(' · ') || id,
          } as TenantGlobalInfo);
        });
        setTenantsGlobales(Array.from(porTenant.values()));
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


  const getAccessTypeCodes = (route: RouteCatalogItem): string[] =>
    Array.isArray((route as any)?.accessType)
      ? (route as any).accessType
          .map((item: any) => String(typeof item === 'string' ? item : item?.accessType || '').trim().toUpperCase())
          .filter(Boolean)
      : [];


  const isHybridPublicRoute = (route: RouteCatalogItem): boolean => {
    const codes = getAccessTypeCodes(route);
    return codes.includes('PUBLIC') && codes.includes('PRIVATE');
  };


  const isPublicRoute = (route: RouteCatalogItem): boolean => getAccessTypeCodes(route).includes('PUBLIC');


  const isPrivateRoute = (route: RouteCatalogItem): boolean => getAccessTypeCodes(route).includes('PRIVATE');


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
  const rutasNavbarPublico = useMemo(
    () =>
      routeCatalog.filter(
        (r) =>
          r.mostrarEnNavbarPublico === true &&
          isPublicRoute(r)
      ),
    [routeCatalog]
  );

  const rutasSidebar = useMemo(
    () =>
      routeCatalog.filter(
        (r) =>
          r.mostrarEnSidebar === true &&
          isPrivateRoute(r)
      ),
    [routeCatalog]
  );

  const rutasConConfig = useMemo(
    () => routeCatalog.filter((r) =>
      (r.accionesPublicas && r.accionesPublicas.length > 0) ||
      (r.accionesPrivadas && r.accionesPrivadas.length > 0) ||
      r.formulariosConfig?.habilitado === true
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
      const creados = Number((response as any)?.creados ?? 0);
      const eliminados = Number((response as any)?.eliminados ?? 0);
      toast.success(
        response?.message
          || `Sincronizacion completada: ${creados} contador(es) creado(s), ${eliminados} huerfano(s) eliminado(s).`
      );
      await refreshMenuTags();
    } catch (error: any) {
      console.error('Error al sincronizar counterTags:', error);
      toast.error(error?.message || 'No se pudo sincronizar los counterTags.');
    } finally {
      setSincronizandoContadores(false);
    }
  };


  const loadCatalog = async () => {
    setLoading(true);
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
        Array.isArray((formulariosResponse as any)?.data?.rutasAcciones)
          ? (formulariosResponse as any).data.rutasAcciones
              .map((route: any) => ({
                iud: String(route?.iud || '').trim(),
                name: String(route?.name || '').trim(),
                path: String(route?.path || '').trim(),
              }))
              .filter((route: FormularioRutaOption) => route.iud)
          : []
      );

      const nextSlots = { ...slots };
      for (const slot of USER_MENU_SLOTS) {
        const route = catalog.find((r) => r.tiquetaNavb === slot.key) ?? null;
        nextSlots[slot.key] = {
          route,
          enabled: route?.mostrarEnMenuUsuario === true,
          label: route?.menuUsuarioLabel ?? '',
          order: route?.menuUsuarioOrder ?? 0,
          saving: false,
          saved: false,
        };
      }
      setSlots(nextSlots);

      const nextNavbarItems = catalog
        .filter((r) => {
          if (!isPublicRoute(r)) return false;
          if (r.mostrarEnSidebar === true && !isHybridPublicRoute(r)) return false;
          return r.mostrarEnNavbarPublico !== undefined;
        })
        .map((r) => ({ route: r, enabled: r.mostrarEnNavbarPublico === true, saving: false }));
      setNavbarItems(nextNavbarItems);
      setSidebarItems(
        catalog
          .filter((r) => r.mostrarEnSidebar === true && isPrivateRoute(r))
          .map((route) => ({ route, enabled: route.mostrarEnSidebar === true, saving: false }))
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo cargar la parametrizacion del menu.');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadCatalog();
  }, []);


  useEffect(() => {
    if (rutasVisibilidadHibrida.length === 0) {
      if (selectedVisibilityRouteId) setSelectedVisibilityRouteId('');
      return;
    }

    const exists = rutasVisibilidadHibrida.some((route) => route.iud === selectedVisibilityRouteId);
    if (!exists) {
      setSelectedVisibilityRouteId(rutasVisibilidadHibrida[0].iud);
    }
  }, [rutasVisibilidadHibrida, selectedVisibilityRouteId]);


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
    const rawGlobalIds: string[] = Array.isArray((tag as any).tenantGlobalIds) && (tag as any).tenantGlobalIds.length > 0
      ? (tag as any).tenantGlobalIds
      : Array.isArray(tag.scope?.tenantGlobalIds) && (tag.scope as any).tenantGlobalIds.length > 0
        ? (tag.scope as any).tenantGlobalIds
        : (tag.tenantGlobalId || tag.scope?.tenantGlobalId)
          ? [tag.tenantGlobalId || tag.scope?.tenantGlobalId!]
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


  const saveSlot = async (key: MenuKey) => {
    const slot = slots[key];
    if (!slot.route) return;

    setSlots((prev) => ({ ...prev, [key]: { ...prev[key], saving: true, saved: false } }));
    try {
      await updateRoute(slot.route.iud, {
        mostrarEnMenuUsuario: slot.enabled,
        tiquetaNavb: slot.enabled ? key : null,
        menuUsuarioLabel: slot.enabled ? slot.label.trim() || null : null,
        menuUsuarioOrder: slot.enabled ? slot.order : 0,
      } as any);
      setSlots((prev) => ({ ...prev, [key]: { ...prev[key], saving: false, saved: true } }));
      setTimeout(() => {
        setSlots((prev) => ({ ...prev, [key]: { ...prev[key], saved: false } }));
      }, 2500);
    } catch (error) {
      console.error(error);
      setSlots((prev) => ({ ...prev, [key]: { ...prev[key], saving: false } }));
      toast.error('No se pudo guardar el slot legacy.');
    }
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
      await updateRoute(item.route.iud, { mostrarEnNavbarPublico: enabled } as any);
      setRouteCatalog((prev) =>
        prev.map((route) =>
          route.iud === item.route.iud ? { ...route, mostrarEnNavbarPublico: enabled } : route
        )
      );
      setSidebarItems((prev) =>
        prev.map((itemState) =>
          itemState.route.iud === item.route.iud
            ? {
                ...itemState,
                route: { ...itemState.route, mostrarEnNavbarPublico: enabled },
              }
            : itemState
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
      await updateRoute(routeIud, { mostrarEnSidebar: enabled } as any);
      setSidebarItems((prev) => {
        const exists = prev.some((entry) => entry.route.iud === routeIud);
        if (enabled && !exists) {
          return [...prev, { route: { ...item, mostrarEnSidebar: true }, enabled: true, saving: false }];
        }
        return prev
          .map((entry) =>
            entry.route.iud === routeIud
              ? { ...entry, enabled, route: { ...entry.route, mostrarEnSidebar: enabled } }
              : entry
          )
          .filter((entry) => entry.enabled);
      });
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


  const removeAccion = async (
    routeIud: string,
    field: 'accionesPublicas' | 'accionesPrivadas',
    method: string
  ) => {
    const route = routeCatalog.find((r) => r.iud === routeIud);
    if (!route) return;
    const current: string[] = Array.isArray((route as any)[field]) ? [...(route as any)[field]] : [];
    const next = current.filter((m) => m !== method);
    setSavingAcciones((prev) => ({ ...prev, [`${routeIud}_${field}`]: true }));
    try {
      await updateRoute(routeIud, { [field]: next } as any);
      setRouteCatalog((prev) =>
        prev.map((r) => r.iud === routeIud ? { ...r, [field]: next } : r)
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo eliminar la accion.');
    } finally {
      setSavingAcciones((prev) => ({ ...prev, [`${routeIud}_${field}`]: false }));
    }
  };


  const clearAcciones = async (
    routeIud: string,
    field: 'accionesPublicas' | 'accionesPrivadas'
  ) => {
    setSavingAcciones((prev) => ({ ...prev, [`${routeIud}_${field}`]: true }));
    try {
      await updateRoute(routeIud, { [field]: [] } as any);
      setRouteCatalog((prev) =>
        prev.map((r) => r.iud === routeIud ? { ...r, [field]: [] } : r)
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo limpiar las acciones.');
    } finally {
      setSavingAcciones((prev) => ({ ...prev, [`${routeIud}_${field}`]: false }));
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
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || 'No se pudo guardar el tag de menu.');
    } finally {
      setSavingTag(false);
    }
  };


  const handleDeleteTag = async (tagId: string) => {
    try {
      const res = await deleteRouteMenuTag(tagId);
      if ((res as any)?.success === false) throw new Error((res as any)?.message || 'Error al eliminar.');
      toast.success('Tag eliminado.');
      if (tagForm.id === tagId) resetTagForm();
      await refreshMenuTags();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.message || 'No se pudo eliminar el tag.');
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
