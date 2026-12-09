import { columnasPersonales } from '@/app/services/datosPersonalesUsuario';
import { useUsuariosAfiliadosRealtime } from '@/app/realtime/useUsuariosAfiliadosRealtime';
import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoGenero, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, getCreacionUsuTenantGlobalSelects, getTipoListarGlobalesContextoRoles, getPermisosCreacionAdminTenantCorporativos, listarPersonasPaginado, postRegistroClient } from '@/app/services/admin/gestionPersonasService';
import { notificarResultadoAlta } from '@/app/services/acceso/resultadoCorreo';
import { TenantActor, SelectOption, TenantGlobalOption, TenantCorpOption, CatalogoData, PersonaForm, PersonaListItem, EMPTY_FORM } from './gestionPersonasTipos';

/**
 * Estado, efectos y acciones de GestionPersonas. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useGestionPersonas() {
  // Estado del actor JWT
  const [actor, setActor] = useState<TenantActor | null>(null);


  // Catálogos
  const [catalogos, setCatalogos] = useState<CatalogoData>({
    tiposDocumento: [],
    generos: [],
    nacionalidades: [],
    prefijos: [],
  });

  const [tenantGlobales, setTenantGlobales] = useState<TenantGlobalOption[]>([]);

  const [tenantCorps, setTenantCorps] = useState<TenantCorpOption[]>([]);

  const [loadingCorps, setLoadingCorps] = useState(false);

  const [loadingCatalogos, setLoadingCatalogos] = useState(true);


  // Formulario
  const [form, setForm] = useState<PersonaForm>(EMPTY_FORM);

  const [submitting, setSubmitting] = useState(false);

  const [sectionOpen, setSectionOpen] = useState<Record<string, boolean>>({
    personal: true,
    contacto: true,
    tenant: true,
    acceso: true,
  });


  // Lista de personas


  const [search, setSearch] = useState('');

  const [tab, setTab] = useState<'formulario' | 'lista'>('formulario');


  // ─── Carga inicial ──────────────────────────────────────────────────────────

  const cargarCatalogos = useCallback(async () => {
    setLoadingCatalogos(true);
    try {
      const API = import.meta.env.VITE_API_BASE_URL ?? '/api';
      const [docsRes, generosRes, nacRes, prefRes, selectsRes, tgsRes] = await Promise.allSettled([
        getPerfilSeguridadTipoDocumentos(API),
        getPerfilSeguridadListarTipoGenero(API),
        getPerfilSeguridadListarTipoNacionalidad(API),
        getPerfilSeguridadListarTipoPrefijo(API),
        getCreacionUsuTenantGlobalSelects(API),
        getTipoListarGlobalesContextoRoles(API),
      ]);

      // Catálogos básicos
      const tiposDocumento: SelectOption[] = docsRes.status === 'fulfilled'
        ? (docsRes.value?.tipos ?? []).map((t: any) => ({ id: String(t?.iud || t?._id || ''), label: String(t?.nombreDocumento || t?.tipos || '') })).filter((x: SelectOption) => x.id)
        : [];
      const generos: SelectOption[] = generosRes.status === 'fulfilled'
        ? (generosRes.value?.generos ?? []).map((g: any) => ({ id: String(g?.id || g?._id || ''), label: String(g?.nombre_genero || '') })).filter((x: SelectOption) => x.id)
        : [];
      const nacionalidades: SelectOption[] = nacRes.status === 'fulfilled'
        ? (nacRes.value?.nacionalidades ?? []).map((n: any) => ({ id: String(n?.iud || n?._id || ''), label: String(n?.naciondalidadss || n?.siglaNaciona || '') })).filter((x: SelectOption) => x.id)
        : [];
      const prefijos: SelectOption[] = prefRes.status === 'fulfilled'
        ? (prefRes.value?.prefijos ?? []).map((p: any) => ({ id: String(p?.iud || p?._id || ''), label: String(p?.prefijoTelefonicoPais || '') })).filter((x: SelectOption) => x.id)
        : [];

      setCatalogos({ tiposDocumento, generos, nacionalidades, prefijos });

      // Actor JWT
      if (selectsRes.status === 'fulfilled') {
        const data = (selectsRes.value as any)?.data || {};
        const actorData: TenantActor = {
          rol: String(data?.actor?.rol || ''),
          tenantSuperAdminId: data?.actor?.tenantSuperAdminId ? String(data.actor.tenantSuperAdminId) : null,
          tenantGlobalId: data?.actor?.tenantGlobalId ? String(data.actor.tenantGlobalId) : null,
          tenantCorporativoId: data?.actor?.tenantCorporativoId ? String(data.actor.tenantCorporativoId) : null,
        };
        setActor(actorData);

        // Pre-set campos si el actor ya tiene un scope fijo
        if (actorData.tenantGlobalId && !actorData.tenantSuperAdminId) {
          setForm((prev) => ({ ...prev, tenantGlobal: actorData.tenantGlobalId! }));
        }
        if (actorData.tenantCorporativoId) {
          setForm((prev) => ({ ...prev, tenantCorporativo: actorData.tenantCorporativoId! }));
        }
      }

      // TenantGlobales
      if (tgsRes.status === 'fulfilled') {
        const raw = (tgsRes.value as any) ?? {};
        const rows: any[] = Array.isArray(raw?.tenants) ? raw.tenants
          : Array.isArray(raw?.data) ? raw.data
          : Array.isArray(raw?.tenantGlobales) ? raw.tenantGlobales
          : [];
        const opts: TenantGlobalOption[] = rows
          .map((r: any) => {
            const id = String(r?.id || r?._id || '').trim();
            const label = String(r?.label || r?.rol || r?.nombre || id);
            const tsaId = r?.tenantSuperAdminId ? String(r.tenantSuperAdminId) : undefined;
            return id ? { id, label, tenantSuperAdminId: tsaId } : null;
          })
          .filter(Boolean) as TenantGlobalOption[];
        setTenantGlobales(opts);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error cargando catálogos');
    } finally {
      setLoadingCatalogos(false);
    }
  }, []);


  useEffect(() => { void cargarCatalogos(); }, [cargarCatalogos]);


  // ─── Cargar TenantCorporativos al cambiar tenantGlobal ──────────────────────

  const cargarCorporativos = useCallback(async (tenantGlobalId: string) => {
    if (!tenantGlobalId) { setTenantCorps([]); return; }
    setLoadingCorps(true);
    try {
      const API = import.meta.env.VITE_API_BASE_URL ?? '/api';
      const res = await getPermisosCreacionAdminTenantCorporativos(API);
      const rows: any[] = Array.isArray(res?.data) ? res.data : Array.isArray(res?.items) ? res.items : [];
      const filtrados: TenantCorpOption[] = rows
        .filter((r: any) => {
          const tg = String(r?.tenantGlobal?._id || r?.tenantGlobal || r?.tenantGlobalId || '').trim();
          return tg === tenantGlobalId || !tenantGlobalId;
        })
        .map((r: any) => {
          const id = String(r?.id || r?._id || '').trim();
          const label = String(r?.label || r?.name || r?.nombre || id);
          const tgId = String(r?.tenantGlobal?._id || r?.tenantGlobal || r?.tenantGlobalId || '').trim();
          return id ? { id, label: `${label} | ${id.slice(0, 8)}...`, tenantGlobalId: tgId } : null;
        })
        .filter(Boolean) as TenantCorpOption[];
      setTenantCorps(filtrados);
    } catch {
      setTenantCorps([]);
    } finally {
      setLoadingCorps(false);
    }
  }, []);


  useEffect(() => {
    if (form.tenantGlobal) void cargarCorporativos(form.tenantGlobal);
    else setTenantCorps([]);
  }, [form.tenantGlobal, cargarCorporativos]);


  // ─── Lista de personas ──────────────────────────────────────────────────────

  // Lista paginada en el servidor; la búsqueda también la resuelve el backend (vuelve a la página 1).
  const listadoPersonas = useListadoPaginado<PersonaListItem>(
    (page, limit) => listarPersonasPaginado(import.meta.env.VITE_API_BASE_URL ?? '/api', page, limit, search.trim()),
    {
      clave: search.trim(),
      tamano: 25,
      activo: tab === 'lista',
      esperaMs: 350,
      alFallar: (err) => toast.error((err as Error)?.message || 'Error cargando personas'),
    },
  );
  const cargarPersonas = useCallback(async () => { listadoPersonas.recargar(); }, [listadoPersonas.recargar]);


  // ─── Helpers de formulario ──────────────────────────────────────────────────

  const setField = (key: keyof PersonaForm, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));


  const toggleSection = (key: string) =>
    setSectionOpen((prev) => ({ ...prev, [key]: !prev[key] }));


  const resetForm = () => {
    setForm(EMPTY_FORM);
    if (actor?.tenantGlobalId && !actor.tenantSuperAdminId)
      setForm((prev) => ({ ...prev, tenantGlobal: actor.tenantGlobalId! }));
    if (actor?.tenantCorporativoId)
      setForm((prev) => ({ ...prev, tenantCorporativo: actor.tenantCorporativoId! }));
  };


  // ─── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const requiredFields: (keyof PersonaForm)[] = ['nombre', 'apellido', 'correo', 'password', 'tipoDocumento', 'numeroDocumento', 'telefono', 'tenantCorporativo'];
    const missing = requiredFields.filter((f) => !form[f].trim());
    if (missing.length) {
      toast.error(`Campos requeridos: ${missing.join(', ')}`);
      return;
    }

    setSubmitting(true);
    try {
      const API = import.meta.env.VITE_API_BASE_URL ?? '/api';

      // Paso 1: Crear cuenta de usuario
      const payload = {
        correo: form.correo.trim(),
        password: form.password.trim(),
        nombre_cliente: form.nombre.trim(),
        apellido: form.apellido.trim(),
        tipoDeIntendidad: form.tipoDocumento || undefined,
        documentoIntentidad: form.numeroDocumento.trim(),
        genero: form.genero || undefined,
        nacionalidad: form.nacionalidad || undefined,
        prefijo: form.prefijo || undefined,
        telefono: form.telefono.trim(),
        fecha_nacimiento: form.fechaNacimiento || undefined,
        tenantCorporativoId: form.tenantCorporativo || undefined,
        rol: 'CLIENTE',
      };

      const resultado = await postRegistroClient(API, payload);
      notificarResultadoAlta(resultado, 'Persona creada correctamente.');
      resetForm();
      if (tab === 'lista') void cargarPersonas();
    } catch (err: any) {
      toast.error(err?.message || 'Error al crear persona');
    } finally {
      setSubmitting(false);
    }
  };


  // ─── Lista visible (ya filtrada y paginada por el backend) ──────────────────
  const personas = listadoPersonas.filas;
  // Columnas listas para pintar; los datos personales llegan solo si el backend lo autoriza.
  const personasFiltradas = personas.map((p: any) => ({
    ...p,
    columnas: columnasPersonales(p.datosPersonales, { nombre: p.perfil?.nombre_cliente, apellido: p.perfil?.apellido }),
  }));
  useUsuariosAfiliadosRealtime(listadoPersonas.recargar);
  const loadingPersonas = listadoPersonas.cargando;

  return {
    cargarPersonas,
    setField,
    toggleSection,
    resetForm,
    handleSubmit,
    personasFiltradas,
    paginacionPersonas: listadoPersonas.controles,
    actor,
    catalogos,
    tenantGlobales,
    tenantCorps,
    loadingCorps,
    loadingCatalogos,
    form,
    submitting,
    sectionOpen,
    personas,
    loadingPersonas,
    search,
    setSearch,
    tab,
    setTab,
  };
}
