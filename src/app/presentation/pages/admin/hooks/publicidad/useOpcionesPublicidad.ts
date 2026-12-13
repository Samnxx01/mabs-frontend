import React, { useEffect, useMemo, useState } from 'react';
import { type PublicidadForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { getRouteCatalog, type RouteCatalogItem } from '@/app/services/routeService';
import inventarioService, { type InventarioTenantGlobalOpcion, type InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import { getEmpleadoGlobalContext, getTenantCorporativos, type TenantCorporativoOption, type TenantGlobalOption } from '@/app/services/empleadoGlobalService';
import { getSeguridadRutasListarRutasPublic } from '@/app/services/admin/publicidadPanelService';
import { API_BASE_URL, mapPublicRouteCatalog, esFormularioOSubformulario, routeMatchesSearch, optionMatchesSearch } from '../publicidadPanelTipos';
import { rutasDesdeFormularios } from './rutasAutorizacion';
import { useAjustarAlCambiar } from '../useAjustarAlCambiar';

/**
 * Rutas y tenants disponibles para el alcance de una publicidad, con sus buscadores.
 * Limpia del formulario las selecciones que dejan de estar permitidas.
 */
export function useOpcionesPublicidad(form: PublicidadForm, setForm: React.Dispatch<React.SetStateAction<PublicidadForm>>) {
  const [routes, setRoutes] = useState<RouteCatalogItem[]>([]);
  const [tenantScopedRoutes, setTenantScopedRoutes] = useState<RouteCatalogItem[] | null>(null);
  const [securityRoutes, setSecurityRoutes] = useState<RouteCatalogItem[]>([]);
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<InventarioTenantSuperAdminOpcion[]>([]);
  const [tenantGlobalesAutorizacion, setTenantGlobalesAutorizacion] = useState<InventarioTenantGlobalOpcion[]>([]);
  const [tenantGlobales, setTenantGlobales] = useState<TenantGlobalOption[]>([]);
  const [tenantCorporativos, setTenantCorporativos] = useState<TenantCorporativoOption[]>([]);
  const [buttonRouteSearch, setButtonRouteSearch] = useState('');
  const [seccionRouteSearch, setSeccionRouteSearch] = useState('');
  /** Busqueda del selector de ruta dentro de las diapositivas. */
  const [diapoRouteSearch, setDiapoRouteSearch] = useState('');
  const [tenantGlobalSearch, setTenantGlobalSearch] = useState('');
  const [formRouteSearch, setFormRouteSearch] = useState('');
  /** Sin catálogos cargados no se puede saber qué selección está permitida. */
  const [opcionesCargadas, setOpcionesCargadas] = useState(false);

  const tenantGlobalOptions = useMemo(() => {
    const byId = new Map<string, TenantGlobalOption>();
    tenantGlobales
      .filter((tenant) => !form.tenantSuperAdminId || tenant.tenantSuperAdminId === form.tenantSuperAdminId)
      .forEach((tenant) => {
        byId.set(tenant.id, tenant);
      });
    tenantGlobalesAutorizacion.forEach((tenant) => {
      byId.set(tenant.iud, {
        id: tenant.iud,
        label: tenant.codigoJerarquia ? `${tenant.codigoJerarquia} - ${tenant.label}` : tenant.label,
        tenantSuperAdminId: form.tenantSuperAdminId || undefined,
      });
    });
    return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [form.tenantSuperAdminId, tenantGlobales, tenantGlobalesAutorizacion]);

  const currentFormRoutes = useMemo(
    () => (form.tenantSuperAdminId ? tenantScopedRoutes ?? [] : routes),
    [form.tenantSuperAdminId, routes, tenantScopedRoutes]
  );

  const filteredSecurityRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, buttonRouteSearch)),
    [buttonRouteSearch, securityRoutes]
  );

  const filteredDiapoRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, diapoRouteSearch)),
    [diapoRouteSearch, securityRoutes]
  );

  const filteredSeccionRoutes = useMemo(
    () => securityRoutes.filter((route) => routeMatchesSearch(route, seccionRouteSearch)),
    [seccionRouteSearch, securityRoutes]
  );

  const filteredTenantGlobalOptions = useMemo(
    () => tenantGlobalOptions.filter((tenant) => optionMatchesSearch(tenant.label, tenantGlobalSearch)),
    [tenantGlobalOptions, tenantGlobalSearch]
  );

  const filteredFormRoutes = useMemo(
    () => currentFormRoutes.filter((route) => routeMatchesSearch(route, formRouteSearch)),
    [currentFormRoutes, formRouteSearch]
  );

  useEffect(() => {
    let mounted = true;

    const loadOptions = async (): Promise<void> => {
      try {
        const [routeRows, publicRoutesRes, tenantCtx, autorizacionCtx] = await Promise.all([
          getRouteCatalog(),
          getSeguridadRutasListarRutasPublic(API_BASE_URL),
          getEmpleadoGlobalContext(),
          inventarioService.obtenerFormulariosAutorizacionOpciones(undefined),
        ]);
        if (!mounted) return;
        const publicPayload = publicRoutesRes as { data?: unknown } | null | undefined;
        const publicRoutes = mapPublicRouteCatalog(Array.isArray(publicPayload?.data) ? publicPayload.data : []);
        const byId = new Map<string, RouteCatalogItem>();
        [...routeRows, ...publicRoutes].filter((route) => route.iud && route.path).forEach((route) => {
          byId.set(route.iud, route);
        });
        const allRoutes = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        const formRoutes = allRoutes.filter(esFormularioOSubformulario);
        const rutasAutorizacion = rutasDesdeFormularios(autorizacionCtx.formularios);
        const formById = new Map<string, RouteCatalogItem>();
        [...formRoutes, ...rutasAutorizacion].filter((route) => route.iud && route.path).forEach((route) => {
          formById.set(route.iud, route);
        });
        setSecurityRoutes(allRoutes);
        setRoutes([...formById.values()].sort((a, b) => a.name.localeCompare(b.name)));
        setTenantScopedRoutes(null);
        setTenantSuperAdmins(autorizacionCtx.tenantSuperAdmins || []);
        setTenantGlobalesAutorizacion(autorizacionCtx.tenantGlobales || []);
        setTenantGlobales(tenantCtx.tenantGlobales);
        setOpcionesCargadas(true);
      } catch {
        if (!mounted) return;
        setRoutes([]);
        setTenantScopedRoutes(null);
        setSecurityRoutes([]);
        setTenantSuperAdmins([]);
        setTenantGlobalesAutorizacion([]);
        setTenantGlobales([]);
      }
    };

    void loadOptions();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadCorporativos = async (): Promise<void> => {
      try {
        const rows = await getTenantCorporativos(form.tenantGlobalId ? { tenantGlobal: form.tenantGlobalId } : undefined);
        if (!mounted) return;
        setTenantCorporativos(rows);
      } catch {
        if (!mounted) return;
        setTenantCorporativos([]);
      }
    };

    void loadCorporativos();

    return () => {
      mounted = false;
    };
  }, [form.tenantGlobalId]);

  // Sin tenant superadmin no hay rutas acotadas (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([form.tenantSuperAdminId], () => { if (!form.tenantSuperAdminId) setTenantScopedRoutes(null); }, { incluirMontaje: true });
  useEffect(() => {
    if (!form.tenantSuperAdminId) return;
    let mounted = true;

    const loadTenantSuperAdminOptions = async (): Promise<void> => {
      try {
        const data = await inventarioService.obtenerFormulariosAutorizacionOpciones(form.tenantSuperAdminId);
        if (!mounted) return;
        const rutasAutorizacion = rutasDesdeFormularios(data.formularios);
        setTenantScopedRoutes(rutasAutorizacion.sort((a, b) => a.name.localeCompare(b.name)));
        setTenantGlobalesAutorizacion(data.tenantGlobales || []);
      } catch {
        if (!mounted) return;
        setTenantScopedRoutes([]);
        setTenantGlobalesAutorizacion([]);
      }
    };

    void loadTenantSuperAdminOptions();

    return () => {
      mounted = false;
    };
  }, [form.tenantSuperAdminId]);

  useEffect(() => {
    if (!opcionesCargadas || !form.tenantGlobalId) return;
    const tenantStillAllowed = tenantGlobalOptions.some((tenant) => tenant.id === form.tenantGlobalId);
    if (!tenantStillAllowed) {
      setForm((prev) => ({
        ...prev,
        tenantGlobalId: '',
        tenantCorporativoId: '',
      }));
    }
  }, [opcionesCargadas, form.tenantGlobalId, tenantGlobalOptions, setForm]);

  useEffect(() => {
    const selectedRouteId = form.routeIds[0];
    if (!opcionesCargadas || !selectedRouteId) return;
    const routeStillAllowed = currentFormRoutes.some((route) => route.iud === selectedRouteId);
    if (!routeStillAllowed) {
      setForm((prev) => ({
        ...prev,
        routeIds: [],
        routePaths: [],
      }));
    }
  }, [opcionesCargadas, currentFormRoutes, form.routeIds, setForm]);

  return {
    tenantGlobalOptions,
    currentFormRoutes,
    filteredSecurityRoutes,
    filteredDiapoRoutes,
    filteredSeccionRoutes,
    filteredTenantGlobalOptions,
    filteredFormRoutes,
    securityRoutes,
    tenantSuperAdmins,
    tenantCorporativos,
    buttonRouteSearch,
    setButtonRouteSearch,
    seccionRouteSearch,
    setSeccionRouteSearch,
    diapoRouteSearch,
    setDiapoRouteSearch,
    tenantGlobalSearch,
    setTenantGlobalSearch,
    formRouteSearch,
    setFormRouteSearch,
  };
}
