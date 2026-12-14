import { useEffect, useRef, useState } from 'react';
import { obtenerBotonesGobernanzaPorRuta, obtenerOpcionesRolesBotones } from '@/app/services/gobernanzaBotonesService';
import { toast } from 'react-toastify';
import { useGobernanzaModuloParametrizar } from '@/app/hooks/gobernanza/useGobernanzaModuloParametrizar';
import { desactivarGobernanzaModulo, fetchGobernanzaModuloFiltrosOpciones, guardarGobernanzaBotonesCatalogo } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import type { GobernanzaFiltroTenantGlobalOpcion, GobernanzaFiltroTenantSuperAdminOpcion, GobernanzaFiltroUsuarioOpcion, GobernanzaModuloFiltrosVistaApi } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import { swalFire } from '@/lib/sweetalert';

type BotonCatalogo = {
  id: string;
  label: string;
  moduleId: string;
  moduleLabel: string;
  groupId: string;
  groupLabel: string;
  routePath: string;
  operation: 'VIEW' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXECUTE';
};

/** Recibe el cat?logo visual como dependencia y coordina sus datos y operaciones. */
export function useTenantGobernanzaCentro(open: boolean, catalogo: readonly BotonCatalogo[]) {
  const [roleOptions, setRoleOptions] = useState<{ roles: { id: string; label: string }[]; rolesGlobales: { id: string; label: string }[] }>({ roles: [], rolesGlobales: [] });
  const [rolIds, setRolIds] = useState<string[]>([]);
  const [rolGlobalIds, setRolGlobalIds] = useState<string[]>([]);
  const [tab, setTab] = useState('usuarios');
  const [showCatalogs, setShowCatalogs] = useState(false);
  const [deletingCatalogSlug, setDeletingCatalogSlug] = useState('');
  const [selectedButtonIds, setSelectedButtonIds] = useState<Set<string>>(new Set());
  const [savingButtonCatalog, setSavingButtonCatalog] = useState(false);
  const [scopeLoading, setScopeLoading] = useState(false);
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  const [tenantGlobales, setTenantGlobales] = useState<GobernanzaFiltroTenantGlobalOpcion[]>([]);
  const [usuarios, setUsuarios] = useState<GobernanzaFiltroUsuarioOpcion[]>([]);
  const [buttonScope, setButtonScope] = useState<GobernanzaModuloFiltrosVistaApi>({ tenantSuperAdminIds: [], tenantGlobalIds: [], usuarioIds: [] });
  const opcionesCargadasRef = useRef(false);
  const parametrizar = useGobernanzaModuloParametrizar({
    moduloSlug: 'tenant-governance',
    open: open && tab === 'rutas',
    menuPathInicial: '/admin/gobernanza/multi-tenant/botones-alcance',
  });

  useEffect(() => {
    if (!open || tab !== 'rutas' || !parametrizar.rutaId) return;
    let vigente = true;
    void obtenerBotonesGobernanzaPorRuta(parametrizar.rutaId).then(botones => {
      if (!vigente) return;
      setSelectedButtonIds(new Set(botones.map((row) => row.buttonId)));
      const scope = botones[0];
      setRolIds(scope?.rolIds || []); setRolGlobalIds(scope?.rolGlobalIds || []);
      if (scope) setButtonScope({ tenantSuperAdminIds: scope.tenantSuperAdminIds || [], tenantGlobalIds: scope.tenantGlobalIds || [], usuarioIds: scope.usuarioIds || [] });
    }).catch(() => { if (vigente) { setRolIds([]); setRolGlobalIds([]); } });
    return () => { vigente = false; };
  }, [open, tab, parametrizar.rutaId]);

  useEffect(() => {
    const stored = parametrizar.configSeleccionada?.botonesCatalogo;
    if (!Array.isArray(stored)) return;
    setSelectedButtonIds(new Set(stored
      .filter((item) => item.estado !== false)
      .map((item) => item.buttonId)
      .filter(Boolean)));
    const primero = stored.find(item => selectedButtonIds.has(item.buttonId)) || stored[0];
    setRolIds((primero as { rolIds?: string[] })?.rolIds || []);
    setRolGlobalIds((primero as { rolGlobalIds?: string[] })?.rolGlobalIds || []);
    const filtros = parametrizar.configSeleccionada?.filtrosVista;
    if (filtros) setButtonScope({
      tenantSuperAdminIds: [...filtros.tenantSuperAdminIds],
      tenantGlobalIds: [...filtros.tenantGlobalIds],
      usuarioIds: [...filtros.usuarioIds],
    });
  }, [parametrizar.configSeleccionada]);

  useEffect(() => {
    if (!open || tab !== 'rutas') return;
    // Catálogos estáticos: se piden una sola vez y se reutilizan al cambiar de pestaña o volver de otro modal.
    if (opcionesCargadasRef.current) return;
    opcionesCargadasRef.current = true;
    void obtenerOpcionesRolesBotones().then(setRoleOptions).catch(() => setRoleOptions({ roles: [], rolesGlobales: [] }));
    let active = true;
    setScopeLoading(true);
    void fetchGobernanzaModuloFiltrosOpciones()
      .then((data) => { if (active) setTenantSuperAdmins(data?.tenantSuperAdmins ?? []); })
      .catch((error) => { opcionesCargadasRef.current = false; toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los tenants'); })
      .finally(() => { if (active) setScopeLoading(false); });
    return () => { active = false; };
  }, [open, tab]);

  useEffect(() => {
    if (!open || tab !== 'rutas' || buttonScope.tenantSuperAdminIds.length === 0) {
      setTenantGlobales([]);
      setUsuarios([]);
      return;
    }
    let active = true;
    setScopeLoading(true);
    void Promise.all(buttonScope.tenantSuperAdminIds.map((id) => fetchGobernanzaModuloFiltrosOpciones(id)))
      .then((responses) => {
        if (!active) return;
        const unique = <T extends { iud: string }>(rows: T[]): T[] => [...new Map(rows.map((row) => [row.iud, row])).values()];
        setTenantGlobales(unique(responses.flatMap((data) => data?.tenantGlobales ?? [])));
        setUsuarios(unique(responses.flatMap((data) => data?.usuarios ?? [])));
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : 'No se pudo cargar la rama del tenant'))
      .finally(() => { if (active) setScopeLoading(false); });
    return () => { active = false; };
  }, [open, tab, buttonScope.tenantSuperAdminIds.join(',')]);

  const toggleScopeId = (key: keyof GobernanzaModuloFiltrosVistaApi, id: string, checked: boolean): void => {
    setButtonScope((current) => {
      const nextIds = checked ? [...new Set([...current[key], id])] : current[key].filter((value) => value !== id);
      const next = { ...current, [key]: nextIds };
      if (key === 'tenantSuperAdminIds' && nextIds.length === 0) {
        next.tenantGlobalIds = [];
        next.usuarioIds = [];
      }
      return next;
    });
  };

  const eliminarCatalogo = async (slug: string, nombre: string): Promise<void> => {
    const result = await swalFire({
      title: '¿Eliminar parametrización?',
      text: `Se desactivará el catálogo "${nombre || slug}".`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;
    setDeletingCatalogSlug(slug);
    try {
      await desactivarGobernanzaModulo(slug);
      toast.success('Catálogo desactivado correctamente');
      parametrizar.refrescarAcciones();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo eliminar el catálogo');
    } finally {
      setDeletingCatalogSlug('');
    }
  };

  const guardarCatalogoBotones = async (): Promise<void> => {
    const rutaId = String(parametrizar.rutaId || '').trim();
    if (!rutaId) {
      toast.error('Selecciona una ruta formulario o subformulario.');
      return;
    }
    const alcance = buttonScope;
    const alcanceTotal = alcance.tenantSuperAdminIds.length + alcance.tenantGlobalIds.length + alcance.usuarioIds.length + rolIds.length + rolGlobalIds.length;
    if (alcanceTotal === 0) {
      toast.error('Selecciona al menos un tenant, usuario, rol o rol global antes de guardar los botones.');
      return;
    }
    const botonesCatalogo = catalogo
      .filter((item) => selectedButtonIds.has(item.id))
      .map((item) => ({
        buttonId: item.id,
        label: item.label,
        moduleId: item.moduleId,
        moduleLabel: item.moduleLabel,
        groupId: item.groupId,
        groupLabel: item.groupLabel,
        routePath: item.routePath,
        operation: item.operation,
        tenantSuperAdminIds: alcance.tenantSuperAdminIds,
        tenantGlobalIds: alcance.tenantGlobalIds,
        usuarioIds: alcance.usuarioIds,
        rolIds,
        rolGlobalIds,
        estado: true,
      }));
    const identifiers = botonesCatalogo.map((item) => item.buttonId);
    if (identifiers.some((id) => !id)) {
      toast.error('Todos los botones seleccionados deben tener identificador.');
      return;
    }
    if (new Set(identifiers).size !== identifiers.length) {
      toast.error('Los identificadores de botones no pueden estar duplicados.');
      return;
    }
    setSavingButtonCatalog(true);
    try {
      await guardarGobernanzaBotonesCatalogo({
        rutaId,
        botonesCatalogo,
      });
      window.dispatchEvent(new Event('governance-buttons-updated'));
      toast.success('Catálogo de botones guardado correctamente');
      parametrizar.refrescarAcciones();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el catálogo de botones');
    } finally {
      setSavingButtonCatalog(false);
    }
  };

    return {
    roleOptions,
    rolIds,
    setRolIds,
    rolGlobalIds,
    setRolGlobalIds,
    tab,
    setTab,
    showCatalogs,
    setShowCatalogs,
    deletingCatalogSlug,
    selectedButtonIds,
    setSelectedButtonIds,
    savingButtonCatalog,
    scopeLoading,
    tenantSuperAdmins,
    tenantGlobales,
    usuarios,
    buttonScope,
    parametrizar,
    toggleScopeId,
    eliminarCatalogo,
    guardarCatalogoBotones,
  };
}
