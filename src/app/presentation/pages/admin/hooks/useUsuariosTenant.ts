import { useState } from 'react';
import { actualizarTenantGlobal, getTenantGlobalSelectsLite } from '@/app/services/tenantUsuariosService';
import { toast } from 'react-toastify';
import { useTenantUsuarios } from '@/app/hooks/useTenantUsuarios';
import { deactivateUser, updateUser } from '@/app/services/adminService';
import { type RolGlobalEditModalProps } from '@/app/hooks/useRolGlobalEditModal';
import { type PerfilSuperAdminOption } from '@/app/presentation/components/admin/usuarios-tenant/RegisUsuDirectoModal';
import { type CorpNode, type TenantGlobalInfo, type TenantUsuario } from '@/app/services/tenantUsuariosService';
import { useAuth } from '@/app/providers/AuthProvider';
import { esUsuarioDios } from '@/app/utils/esDios';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { normalizePublicIdForApi, resolveEntityPublicId, type EntityRef } from '@/app/utils/entityPublicId';
import { countTenantSuperSaTree } from './usuariosTenantTipos';
import type { SesionConHerencia } from './dashboardTipos';

/** Opción de los selects de edición de un tenant global (cada lista usa sus propios campos de texto). */
export interface OpcionSelectTenantGlobal extends Record<string, unknown> {
  iud?: string | null;
  _id?: string | null;
  id?: string | null;
  label?: string;
  tipo_acceso_apis?: string;
  sigla?: string;
  rol?: string;
  generation_tenant?: string | number;
  dominio?: string;
}

/**
 * Usuario que reciben los modales de edición de rol. Esos modales (fuera de esta zona) declaran su propio tipo con
 * `rol` sin `null`; el valor que llega es el mismo de la jerarquía, por eso se convierte al guardarlo en el estado.
 */
type UsuarioEdicionGlobal = NonNullable<RolGlobalEditModalProps['usuario']>;
type UsuarioEdicionCorp = { iud?: string; _id?: string; correo: string; rol?: string };

/** Tenant global en edición: el listado de jerarquía más las referencias que se envían al guardar. */
export type TenantGlobalEditable = TenantGlobalInfo & {
  tipo_tenant?: unknown;
  ownerType?: unknown;
  rolesMabs?: unknown;
  nvlGeneracionTenant?: unknown;
  apisDominios?: unknown;
};

/** Listas de opciones de los selects de edición del tenant global. */
interface SelectsTenantGlobal {
  rolesMabs: OpcionSelectTenantGlobal[];
  tiposTenant: OpcionSelectTenantGlobal[];
  nivelesGlobales: OpcionSelectTenantGlobal[];
  dominios: OpcionSelectTenantGlobal[];
}

/**
 * Estado, efectos y acciones de UsuariosTenant. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
/**
 * Si el backend marcó al usuario como principal sin reglas ni herencias propias, queda sin acceso hasta que se
 * parametrice: se avisa para que el administrador lo parametrice (Reglas y Herencias por usuario).
 */
const avisarSiRequiereParametrizacion = (respuesta: unknown): void => {
  const datos = respuesta as { requiereParametrizacion?: boolean; avisoParametrizacion?: string } | null | undefined;
  if (datos?.requiereParametrizacion !== true) return;
  toast.warning(datos.avisoParametrizacion || 'El usuario principal debe parametrizarse; estará sin acceso hasta entonces.', { toastId: 'principal-sin-parametrizar', autoClose: 12000 });
};

export function useUsuariosTenant() {
  const { token, user: usuarioSesion } = useAuth();

  // El rol de la sesión puede venir en varios campos según cómo se armó el usuario; DIOS en cualquiera cuenta.
  const esRolDios = esUsuarioDios(usuarioSesion);

  const realtimeConnected = useRealtimeConnectionStatus();

  const {
    jerarquia,
    loadingJerarquia,
    errorJerarquia,
    refetch,
    isCreatingGlobal,
    errorCrearGlobal,
    crearUsuarioGlobal,
    isCreatingCorp,
    errorCrearCorp,
    crearUsuarioCorporativo,
    isCreatingSuperAdmin,
    errorCrearSuperAdmin,
    crearUsuarioSuperAdmin,
    isSincronizandoCanReferir,
    errorSincronizarCanReferir,
    sincronizarCanReferirUsuarios,
    isSincronizandoGlobalCanReferir,
    errorSincronizarGlobalCanReferir,
    sincronizarGlobalCanReferirUsuarios,
  } = useTenantUsuarios();


  // Modal global
  const [modalGlobal, setModalGlobal] = useState(false);


  // Modal SuperAdmin
  const [modalSuperAdmin, setModalSuperAdmin] = useState(false);

  const [modalRegisUsu, setModalRegisUsu] = useState(false);


  // Modal corporativo — guarda el nodo seleccionado
  const [nodoCorp, setNodoCorp] = useState<CorpNode | null>(null);


  // Modales de gestión de roles
  const [modalRolesGlobales, setModalRolesGlobales] = useState(false);

  const [modalRolesTg, setModalRolesTg] = useState(false);

  const [modalRolesCorporativos, setModalRolesCorporativos] = useState(false);

  const [modalParametrizacionMarco, setModalParametrizacionMarco] = useState(false);

  const [modalListadoUsuariosRolCorp, setModalListadoUsuariosRolCorp] = useState(false);

  const [modalListadoSaTgTc, setModalListadoSaTgTc] = useState(false);

  const [modalGobernanza, setModalGobernanza] = useState(false);

  const [modalAuditoriaUsuarios, setModalAuditoriaUsuarios] = useState(false);

  const [retornoGobernanza, setRetornoGobernanza] = useState(false);


  const abrirDesdeGobernanza = (abrir: (open: boolean) => void): void => {
    setRetornoGobernanza(true);
    setModalGobernanza(false);
    abrir(true);
  };


  const cerrarSubmodalGobernanza = (cerrar: () => void): void => {
    cerrar();
    if (!retornoGobernanza) return;
    setRetornoGobernanza(false);
    window.setTimeout(() => setModalGobernanza(true), 120);
  };


  const scope = jerarquia?.scope ?? null;

  const perfilesSuperAdmin: PerfilSuperAdminOption[] = Array.from(
    new Map((jerarquia?.superAdmins ?? []).map((usuario) => {
      const id = resolveEntityPublicId(usuario.perfil);
      const nombre = [usuario.perfil?.nombre, usuario.perfil?.apellido].filter(Boolean).join(' ').trim();
      return [id, { id, label: nombre ? `${nombre} · ${usuario.correo}` : usuario.correo }] as const;
    }).filter(([id]) => Boolean(id))).values(),
  );


  // Lista de TenantGlobales para el selector del SUPER_ADMIN
  const tenantsGlobalesInfo: TenantGlobalInfo[] = (jerarquia?.tenantsGlobales ?? [])
    .map(tg => tg.tenantGlobal)
    .filter((tg): tg is TenantGlobalInfo => tg !== null);


  const sincronizarCorporativo = async (canReferir: boolean) => {
    const tenantCorporativoId = resolveEntityPublicId(nodoCorp?.tenantCorporativo);
    if (!tenantCorporativoId) throw new Error('No se pudo determinar el tenant corporativo');
    return sincronizarCanReferirUsuarios({
      tenantCorporativoId: normalizePublicIdForApi(tenantCorporativoId),
      canReferir,
    });
  };


  // ─── Editar Usuario Global (SA o TG) ─────────────────────────────────────
  const [editUserModal, setEditUserModal] = useState(false);

  const [editUserTarget, setEditUserTarget] = useState<UsuarioEdicionGlobal | null>(null);

  const [editUserSaving, setEditUserSaving] = useState(false);

  const [editUserDeactivating, setEditUserDeactivating] = useState(false);

  const [editUserTG, setEditUserTG] = useState<TenantGlobalInfo | null>(null);


  const openEditUser = (u: TenantUsuario | UsuarioEdicionGlobal, tg?: TenantGlobalInfo | null) => {
    setEditUserTarget(u as UsuarioEdicionGlobal);
    setEditUserTG(tg ?? null);
    setEditUserModal(true);
  };


  /**
   * "Usuario principal (padre)": DIOS lo marca en cualquier tenant; un principal, solo en las subramas de su
   * tenant. El backend lo valida de nuevo.
   */
  // Estado de la propia sesión respecto al principal de su rol y tenant (lo entrega el servidor al cargar el perfil).
  const sesionEsPrincipal = (usuarioSesion as SesionConHerencia | null | undefined)?.usuarioPrincipalRol === true;

  const sesionSoloConsulta = !sesionEsPrincipal && (usuarioSesion as SesionConHerencia | null | undefined)?.hayPrincipalEnMiRol === true && !esRolDios;

  // DIOS lo marca en cualquier tenant; un principal puede designar a otro de su mismo tenant y rol o de las
  // subramas bajo su tenant (queda como su hijo en la jerarquía). El backend valida el detalle y responde con
  // el motivo si no corresponde.
  const permitirUsuarioPrincipal = Boolean(editUserTarget) && (esRolDios || sesionEsPrincipal);


  const handleGuardarGlobal = async (id: string, body: Record<string, string>) => {
    setEditUserSaving(true);
    try {
      const respuesta = await updateUser(id, body);
      toast.success('Guardado correctamente');
      avisarSiRequiereParametrizacion(respuesta);
      cerrarSubmodalGobernanza(() => setEditUserModal(false));
      refetch();
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || 'Error al guardar'));
      throw new Error(String((err as Error)?.message || 'Error al guardar'));
    } finally {
      setEditUserSaving(false);
    }
  };


  const handleDesactivarGlobal = async (id: string) => {
    setEditUserDeactivating(true);
    try {
      await deactivateUser(id);
      toast.success('Usuario desactivado');
      cerrarSubmodalGobernanza(() => setEditUserModal(false));
      refetch();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al desactivar usuario');
      throw err;
    } finally {
      setEditUserDeactivating(false);
    }
  };


  // ─── Editar Usuario Corporativo ───────────────────────────────────────────
  const [editCorpModal, setEditCorpModal] = useState(false);

  const [editCorpTarget, setEditCorpTarget] = useState<UsuarioEdicionCorp | null>(null);

  const [editCorpNodo, setEditCorpNodo] = useState<CorpNode | null>(null);

  const [editCorpSaving, setEditCorpSaving] = useState(false);

  const [editCorpError, setEditCorpError] = useState<Error | null>(null);


  const openEditCorp = (u: TenantUsuario | UsuarioEdicionCorp, corp: CorpNode) => {
    setEditCorpTarget(u as UsuarioEdicionCorp);
    setEditCorpNodo(corp);
    setEditCorpError(null);
    setEditCorpModal(true);
  };


  const handleGuardarCorp = async (id: string, body: Record<string, string>) => {
    setEditCorpSaving(true);
    setEditCorpError(null);
    try {
      const respuesta = await updateUser(id, body);
      toast.success('Guardado correctamente');
      avisarSiRequiereParametrizacion(respuesta);
      setEditCorpModal(false);
      refetch();
    } catch (err: unknown) {
      const e = new Error(String((err as Error)?.message || 'Error al guardar'));
      setEditCorpError(e);
      throw e;
    } finally {
      setEditCorpSaving(false);
    }
  };


  // ─── Editar TenantGlobal (registro) ──────────────────────────────────────
  const [editTGModal, setEditTGModal] = useState(false);

  const [editTGTarget, setEditTGTarget] = useState<TenantGlobalEditable | null>(null);

  const [editTGForm, setEditTGForm] = useState({ tipo_tenant: '', ownerType: '', rolesMabs: '', nvlGeneracionTenant: '', apisDominios: '' });

  const [editTGSaving, setEditTGSaving] = useState(false);

  const [tgSelects, setTgSelects] = useState<SelectsTenantGlobal>({ rolesMabs: [], tiposTenant: [], nivelesGlobales: [], dominios: [] });

  const [tgSelectsLoading, setTgSelectsLoading] = useState(false);


  const openEditTG = async (tg: TenantGlobalEditable) => {
    setEditTGTarget(tg);
    setEditTGForm({
      tipo_tenant: resolveEntityPublicId(tg?.tipo_tenant as EntityRef) || String(tg?.tipo_tenant || ''),
      ownerType: resolveEntityPublicId(tg?.ownerType as EntityRef) || String(tg?.ownerType || ''),
      rolesMabs: resolveEntityPublicId(tg?.rolesMabs as EntityRef) || String(tg?.rolesMabs || ''),
      nvlGeneracionTenant: resolveEntityPublicId(tg?.nvlGeneracionTenant as EntityRef) || String(tg?.nvlGeneracionTenant || ''),
      apisDominios: resolveEntityPublicId(tg?.apisDominios as EntityRef) || String(tg?.apisDominios || ''),
    });
    setEditTGModal(true);
    setTgSelectsLoading(true);
    try {
      setTgSelects(await getTenantGlobalSelectsLite() as SelectsTenantGlobal);
    } catch {
      toast.error('Error cargando opciones');
    } finally {
      setTgSelectsLoading(false);
    }
  };


  const handleGuardarTG = async () => {
    const id = resolveEntityPublicId(editTGTarget);
    if (!id) { toast.error('Sin ID de tenant global'); return; }
    if (!editTGForm.tipo_tenant.trim()) { toast.error('Tipo Tenant es obligatorio'); return; }

    if (!editTGForm.rolesMabs.trim()) { toast.error('Rol Mabs es obligatorio'); return; }
    if (!editTGForm.nvlGeneracionTenant.trim()) { toast.error('Nivel Generación Tenant es obligatorio'); return; }
    if (!editTGForm.apisDominios.trim()) { toast.error('APIs Dominios es obligatorio'); return; }
    const body: Record<string, string> = {
      tipo_tenant: normalizePublicIdForApi(editTGForm.tipo_tenant),
      ...(editTGForm.ownerType.trim() && { ownerType: normalizePublicIdForApi(editTGForm.ownerType) }),
      rolesMabs: normalizePublicIdForApi(editTGForm.rolesMabs),
      nvlGeneracionTenant: normalizePublicIdForApi(editTGForm.nvlGeneracionTenant),
      apisDominios: normalizePublicIdForApi(editTGForm.apisDominios),
    };
    setEditTGSaving(true);
    try {
      await actualizarTenantGlobal(id, body);
      toast.success('Tenant global actualizado');
      setEditTGModal(false);
      refetch();
    } catch (err: unknown) {
      toast.error(String((err as Error)?.message || 'Error al actualizar tenant global'));
    } finally {
      setEditTGSaving(false);
    }
  };


  // Dominios y claves: el diálogo monta su propio panel (modules/parametrizacion-sistema).
  const [modalDominios, setModalDominios] = useState(false);


  const ocultarColumnaSaLibre =
    jerarquia?.jerarquiaAlcance?.ocultarColumnaSaSinJerarquiaCorporativa === true;

  const showSuperAdmins = scope === 'SUPER_ADMIN' && !ocultarColumnaSaLibre;

  const showCorpSection =
    scope === 'SUPER_ADMIN' || scope === 'TENANT_GLOBAL' || scope === 'CORPORATIVO';

  const tgNodes = jerarquia?.tenantsGlobales ?? [];

  const hasTenantGlobalTree = tgNodes.length > 0;

  const tenantSuperTenantsLibres = jerarquia?.tenantSuperTenantsSinCorporativoEnCounter ?? [];

  const countSaLibres = countTenantSuperSaTree(tenantSuperTenantsLibres);

  const countUsuariosSaLibres = jerarquia?.superAdmins.length ?? 0;


  let nextOrden = 1;

  const ordenSa = showSuperAdmins ? nextOrden++ : 0;

  const ordenCorp = showCorpSection ? nextOrden++ : 0;

  const ordenTg = hasTenantGlobalTree ? nextOrden++ : 0;


  const showConnectorSa = showSuperAdmins && (showCorpSection || hasTenantGlobalTree);

  const showConnectorCorp = showCorpSection && hasTenantGlobalTree;

  return {
    realtimeConnected,
    abrirDesdeGobernanza,
    cerrarSubmodalGobernanza,
    scope,
    perfilesSuperAdmin,
    tenantsGlobalesInfo,
    sincronizarCorporativo,
    openEditUser,
    sesionEsPrincipal,
    sesionSoloConsulta,
    permitirUsuarioPrincipal,
    handleGuardarGlobal,
    handleDesactivarGlobal,
    openEditCorp,
    handleGuardarCorp,
    openEditTG,
    handleGuardarTG,
    showSuperAdmins,
    showCorpSection,
    tgNodes,
    hasTenantGlobalTree,
    tenantSuperTenantsLibres,
    countSaLibres,
    countUsuariosSaLibres,
    ordenSa,
    ordenCorp,
    ordenTg,
    showConnectorSa,
    showConnectorCorp,
    modalGlobal,
    setModalGlobal,
    modalSuperAdmin,
    setModalSuperAdmin,
    modalRegisUsu,
    setModalRegisUsu,
    nodoCorp,
    setNodoCorp,
    modalRolesGlobales,
    setModalRolesGlobales,
    modalRolesTg,
    setModalRolesTg,
    modalRolesCorporativos,
    setModalRolesCorporativos,
    modalParametrizacionMarco,
    setModalParametrizacionMarco,
    modalListadoUsuariosRolCorp,
    setModalListadoUsuariosRolCorp,
    modalListadoSaTgTc,
    setModalListadoSaTgTc,
    modalGobernanza,
    setModalGobernanza,
    modalAuditoriaUsuarios,
    setModalAuditoriaUsuarios,
    setRetornoGobernanza,
    editUserModal,
    setEditUserModal,
    editUserTarget,
    editUserSaving,
    editUserDeactivating,
    editUserTG,
    editCorpModal,
    setEditCorpModal,
    editCorpTarget,
    editCorpNodo,
    editCorpSaving,
    editCorpError,
    editTGModal,
    setEditTGModal,
    editTGTarget,
    editTGForm,
    setEditTGForm,
    editTGSaving,
    tgSelects,
    tgSelectsLoading,
    token,
    jerarquia,
    loadingJerarquia,
    errorJerarquia,
    refetch,
    isCreatingGlobal,
    errorCrearGlobal,
    crearUsuarioGlobal,
    isCreatingCorp,
    errorCrearCorp,
    crearUsuarioCorporativo,
    isCreatingSuperAdmin,
    errorCrearSuperAdmin,
    crearUsuarioSuperAdmin,
    isSincronizandoCanReferir,
    errorSincronizarCanReferir,
    isSincronizandoGlobalCanReferir,
    errorSincronizarGlobalCanReferir,
    sincronizarGlobalCanReferirUsuarios,
    modalDominios,
    setModalDominios,
  };
}

/** Forma del ctx y acciones que devuelve `useUsuariosTenant` (la usan los componentes de sección). */
export type UsuariosTenantEstado = ReturnType<typeof useUsuariosTenant>;
