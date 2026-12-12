import { columnasPersonales } from '@/app/services/datosPersonalesUsuario';
import { useUsuariosAfiliadosRealtime } from '@/app/realtime/useUsuariosAfiliadosRealtime';
import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoGenero, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, getCreacionUsuTenantGlobalSelects, getTipoListarGlobalesContextoRoles, getPermisosCreacionAdminTenantCorporativos, listarPersonasPaginado, postRegistroClient } from '@/app/services/admin/gestionPersonasService';
import { notificarResultadoAlta } from '@/app/services/acceso/resultadoCorreo';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { opcionesGeneros, opcionesNacionalidades, opcionesPrefijos, opcionesTiposDocumento } from '@/app/utils/opcionesCatalogoPersona';
import { TenantActor, SelectOption, TenantGlobalOption, TenantCorpOption, CatalogoData, PersonaForm, PersonaListItem, EMPTY_FORM, type RespuestaSelectsActor, type FilaTenantListado, type RespuestaListadoTenants, tenantGlobalDeFila } from './gestionPersonasTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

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
      const tiposDocumento: SelectOption[] = docsRes.status === 'fulfilled' ? opcionesTiposDocumento(docsRes.value) : [];
      const generos: SelectOption[] = generosRes.status === 'fulfilled' ? opcionesGeneros(generosRes.value) : [];
      const nacionalidades: SelectOption[] = nacRes.status === 'fulfilled' ? opcionesNacionalidades(nacRes.value) : [];
      const prefijos: SelectOption[] = prefRes.status === 'fulfilled' ? opcionesPrefijos(prefRes.value) : [];

      setCatalogos({ tiposDocumento, generos, nacionalidades, prefijos });

      // Actor JWT
      if (selectsRes.status === 'fulfilled') {
        const data = (selectsRes.value as RespuestaSelectsActor)?.data || {};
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
        const raw = (tgsRes.value as RespuestaListadoTenants) ?? {};
        const rows: FilaTenantListado[] = Array.isArray(raw?.tenants) ? raw.tenants
          : Array.isArray(raw?.data) ? raw.data
          : Array.isArray(raw?.tenantGlobales) ? raw.tenantGlobales
          : [];
        const opts: TenantGlobalOption[] = rows
          .map((r) => {
            const id = String(r?.id || r?._id || '').trim();
            const label = String(r?.label || r?.rol || r?.nombre || id);
            const tsaId = r?.tenantSuperAdminId ? String(r.tenantSuperAdminId) : undefined;
            return id ? { id, label, tenantSuperAdminId: tsaId } : null;
          })
          .filter(Boolean) as TenantGlobalOption[];
        setTenantGlobales(opts);
      }
    } catch (err: unknown) {
      toast.error((err as Error)?.message || 'Error cargando catálogos');
    } finally {
      setLoadingCatalogos(false);
    }
  }, []);


  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  useEffect(() => { void cargarCatalogos(); }, [cargarCatalogos]);

  // Catálogos de perfil cambiados por el admin: se releen en silencio sin tocar el formulario en curso.
  useEventoRealtime('catalogosPerfil', () => {
    const API = import.meta.env.VITE_API_BASE_URL ?? '/api';
    void Promise.allSettled([
      getPerfilSeguridadTipoDocumentos(API),
      getPerfilSeguridadListarTipoGenero(API),
      getPerfilSeguridadListarTipoNacionalidad(API),
      getPerfilSeguridadListarTipoPrefijo(API),
    ]).then(([docs, generos, nac, pref]) => setCatalogos((previo) => ({
      tiposDocumento: docs.status === 'fulfilled' ? opcionesTiposDocumento(docs.value) : previo.tiposDocumento,
      generos: generos.status === 'fulfilled' ? opcionesGeneros(generos.value) : previo.generos,
      nacionalidades: nac.status === 'fulfilled' ? opcionesNacionalidades(nac.value) : previo.nacionalidades,
      prefijos: pref.status === 'fulfilled' ? opcionesPrefijos(pref.value) : previo.prefijos,
    })));
  });


  // ─── Cargar TenantCorporativos al cambiar tenantGlobal ──────────────────────

  const cargarCorporativos = useCallback(async (tenantGlobalId: string) => {
    if (!tenantGlobalId) { setTenantCorps([]); return; }
    setLoadingCorps(true);
    try {
      const API = import.meta.env.VITE_API_BASE_URL ?? '/api';
      const res = await getPermisosCreacionAdminTenantCorporativos(API);
      const rows: FilaTenantListado[] = Array.isArray(res?.data) ? res.data : Array.isArray(res?.items) ? res.items : [];
      const filtrados: TenantCorpOption[] = rows
        .filter((r) => {
          const tg = tenantGlobalDeFila(r);
          return tg === tenantGlobalId || !tenantGlobalId;
        })
        .map((r) => {
          const id = String(r?.id || r?._id || '').trim();
          const label = String(r?.label || r?.name || r?.nombre || id);
          const tgId = tenantGlobalDeFila(r);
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


  // Sin tenant global elegido no hay corporativos (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([form.tenantGlobal], () => { if (!form.tenantGlobal) setTenantCorps([]); });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    if (form.tenantGlobal) void cargarCorporativos(form.tenantGlobal);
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
  const recargarListadoPersonas = listadoPersonas.recargar;
  const cargarPersonas = useCallback(async () => { recargarListadoPersonas(); }, [recargarListadoPersonas]);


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
    } catch (err: unknown) {
      toast.error((err as Error)?.message || 'Error al crear persona');
    } finally {
      setSubmitting(false);
    }
  };


  // ─── Lista visible (ya filtrada y paginada por el backend) ──────────────────
  const personas = listadoPersonas.filas;
  // Columnas listas para pintar; los datos personales llegan solo si el backend lo autoriza.
  const personasFiltradas = personas.map((p) => ({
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
