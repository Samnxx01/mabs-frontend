import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { paginarFilas } from '@/app/services/listas/paginarFilas';
import { getJerarquiaUsuarios, TenantGlobalInfo, TenantGlobalNode } from '@/app/services/tenantUsuariosService';
import { type AlcanceMultinivel } from '../ParametrizacionGenyProcent/ParametrizacionGenyProcent';
import { socketListeners, socketCleanup } from '@/app/socket/socketEvents';
import { aplicarPaletaEnApp } from '@/app/utils/ColorUtils';
import { type ColoresPaleta } from '@/app/utils/ColorUtils';
import { obtenerColoresPublico, guardarColoresApp, fusionarColoresApp } from '@/app/services/coloresAppService';
import { type ColoresApp } from '@/app/services/coloresAppService';
import { adminEntityId, sameAdminEntityId } from '@/app/utils/adminEntityId';
import { useNivelesReferidoRealtime } from '@/app/realtime/useNivelesReferidoRealtime';
import { useUserPresence } from '@/app/realtime/useUserPresence';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { USER_MANAGEMENT_ACTION_IDS } from '@/app/presentation/actions';
import { getGovernanceParametrizacionGlobal, getRegistroListarRegistro, putSeguridadPruebasActualizarRegistro, getRegistroAdminUsuariosHistorialCorreo, postRegistroAdminUsuariosEnviarCambioPassword, getRegistroAdminPasswordCaducidadTipos, putRegistroAdminPasswordCaducidadTipos, postRegistroAdminPasswordCaducidadAsignar, deleteRegistroAdminUsuariosDefinitivo, postRegistroAdminUsuariosCerrarSesion, putGovernanceParametrizacionGlobal, putGovernanceParametrizacionGlobal2 } from '@/app/services/admin/dashboardService';
import { PaletaColores, DashboardUser, DashboardTextConfig, TipoCaducidadPassword, HistorialCorreo, CapacidadCerrarSesiones, CapacidadParametrizarCierreSesiones, DASHBOARD_TEXT_CONFIG_KEY, DEFAULT_DASHBOARD_TEXT_CONFIG, normalizeTenantGlobalInfo, findTenantGlobalById, loadDashboardTextConfig, esSoloConsultaPorPrincipal } from './dashboardTipos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/** Respuesta del listado de usuarios: filas (en `data` o `usuarios`) y capacidades de cierre de sesiones. */
interface RespuestaListadoUsuarios {
  data?: unknown;
  usuarios?: unknown;
  capacidades?: {
    cerrarSesionesUsuarios?: { permitido?: boolean; alcance?: string; tenantSuperAdminId?: unknown; politicaCodigo?: unknown };
    parametrizarCierreSesionesUsuarios?: { permitido?: boolean; alcance?: string; tenantSuperAdminId?: unknown; buttonId?: unknown };
  };
}

/**
 * Estado, efectos y acciones de Dashboard. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useDashboard() {
  const { user } = useAuth();

  // Con un principal marcado en mi rol/tenant, quien no lo es solo consulta (el backend también bloquea la escritura).
  const soloConsulta = esSoloConsultaPorPrincipal(user);

  const tituloSoloConsulta = soloConsulta ? 'Solo el usuario principal (padre) de tu rol y tenant puede administrar: tu acceso es de consulta.' : undefined;

  const onlineUserKeys = useUserPresence(true);

  const onlineUsersSignature = useMemo(
    () => [...onlineUserKeys].sort().join('|'),
    [onlineUserKeys],
  );


  // ── Usuarios ──────────────────────────────────────────────────────────────
  const [usuarios, setUsuarios] = useState<DashboardUser[]>([]);

  const [usuariosPagina, setUsuariosPagina] = useState(1);
  const [usuariosPorPagina, setUsuariosPorPagina] = useState(10);
  const [usuariosModalOpen, setUsuariosModalOpen] = useState(false);
  const [usuariosLoading, setUsuariosLoading] = useState(false);

  const [usuarioSearch, setUsuarioSearch] = useState('');

  const [editingUser, setEditingUser] = useState<DashboardUser | null>(null);

  const [userEditSaving, setUserEditSaving] = useState(false);

  const [passwordEmailSending, setPasswordEmailSending] = useState(false);

  const [emailChangeConfirmOpen, setEmailChangeConfirmOpen] = useState(false);

  const [historyUser, setHistoryUser] = useState<DashboardUser | null>(null);

  const [emailHistory, setEmailHistory] = useState<HistorialCorreo[]>([]);

  const [emailHistoryLoading, setEmailHistoryLoading] = useState(false);

  const [caducidadOpen, setCaducidadOpen] = useState(false);

  const [caducidadLoading, setCaducidadLoading] = useState(false);

  const [caducidadSaving, setCaducidadSaving] = useState(false);

  const [tiposCaducidad, setTiposCaducidad] = useState<TipoCaducidadPassword[]>([]);

  const [tipoCaducidadCodigo, setTipoCaducidadCodigo] = useState('');

  const [caducidadForm, setCaducidadForm] = useState({ nombre: '', codigo: '', duracionDias: '90', descripcion: '' });

  const [caducidadUsuarios, setCaducidadUsuarios] = useState<string[]>([]);

  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const [deleteCandidate, setDeleteCandidate] = useState<DashboardUser | null>(null);

  const [sessionCloseCandidate, setSessionCloseCandidate] = useState<DashboardUser | null>(null);

  const [closingSessionUserId, setClosingSessionUserId] = useState<string | null>(null);

  const [parametrizacionCierreOpen, setParametrizacionCierreOpen] = useState(false);

  const [perfilesOpen, setPerfilesOpen] = useState(false);

  const [capacidadCerrarSesiones, setCapacidadCerrarSesiones] = useState<CapacidadCerrarSesiones>({
    permitido: false,
    alcance: null,
    tenantSuperAdminId: null,
    politicaCodigo: null,
  });

  const [capacidadParametrizarCierreSesiones, setCapacidadParametrizarCierreSesiones] = useState<CapacidadParametrizarCierreSesiones>({
    permitido: false,
    alcance: null,
    tenantSuperAdminId: null,
    buttonId: USER_MANAGEMENT_ACTION_IDS.MANAGE_SESSION_CLOSURE_POLICY,
  });

  const [userEditForm, setUserEditForm] = useState({
    correo: '', password: '', rol: '', passwordCambioProgramado: false, passwordCambioDias: '30',
  });


  // ── Tenants ───────────────────────────────────────────────────────────────
  const [tenantsGlobales, setTenantsGlobales] = useState<TenantGlobalInfo[]>([]);

  const [loadingTenants, setLoadingTenants] = useState(false);

  const [selectedTenantGlobalId, setSelectedTenantGlobalId] = useState<string | null>(null);

  const [modoReferir, setModoReferir] = useState<'TODOS' | 'SELECCION' | 'INHABILITADO'>('TODOS');

  // Alcance del TenantGlobal sobre la parametrización multinivel; lo define su SuperAdmin.
  const [alcanceMultinivel, setAlcanceMultinivel] = useState<AlcanceMultinivel>('VER');

  const [recargaAlcance, setRecargaAlcance] = useState(0);

  const [alcanceDialogOpen, setAlcanceDialogOpen] = useState(false);

  const [alcanceDraft, setAlcanceDraft] = useState<AlcanceMultinivel>('VER');

  const [savingAlcance, setSavingAlcance] = useState(false);

  // Agrupación por TenantSuperAdmin (solo útil a roles globales, que ven varios SA).
  const [tgSuperAdminMap, setTgSuperAdminMap] = useState<Record<string, { id: string; label: string }>>({});

  const [superAdminsLista, setSuperAdminsLista] = useState<{ id: string; label: string }[]>([]);

  const [selectedSuperAdminId, setSelectedSuperAdminId] = useState<string | null>(null);

  const [loadingParametrizacion, setLoadingParametrizacion] = useState(false);

  const [savingModoReferir, setSavingModoReferir] = useState(false);


  // ── Paleta de colores ─────────────────────────────────────────────────────
  const [paletaModalOpen, setPaletaModalOpen] = useState(false);

  const [ayudaPaletaOpen, setAyudaPaletaOpen] = useState(false);

  const [paletaColores, setPaletaColores] = useState<PaletaColores>(() => fusionarColoresApp());

  const [paletaLoading, setPaletaLoading] = useState(false);

  const [paletaSaving, setPaletaSaving] = useState(false);

  const [textoDashboard, setTextoDashboard] = useState<DashboardTextConfig>(() => loadDashboardTextConfig());

  const [textoDashboardDraft, setTextoDashboardDraft] = useState<DashboardTextConfig>(() => loadDashboardTextConfig());

  const [textoDashboardOpen, setTextoDashboardOpen] = useState(false);


  // ── Roles y scope ─────────────────────────────────────────────────────────
  const tenantScope = user?.auth?.tenantScope || {};

  const actorScope = {
    tenantSuperAdminId: adminEntityId(user?.tenantSuperAdminId || tenantScope?.tenantSuperAdminId) || null,
    tenantGlobalId: adminEntityId(user?.tenantGlobalId || tenantScope?.tenantGlobalId) || null,
  };

  const userRol = String(user?.rol || '').toUpperCase();

  const esRolGlobal = ['DIOS', 'DESAROLLADOR'].includes(userRol);

  const esSuperAdmin = (!!(actorScope.tenantSuperAdminId && !actorScope.tenantGlobalId)) || esRolGlobal;

  const mostrarSeccionMultinivel = !!(actorScope.tenantSuperAdminId || actorScope.tenantGlobalId) || esRolGlobal;

  const resolvedActorTenantGlobalId = useMemo(() => {
    if (!actorScope.tenantGlobalId) return null;
    const match = findTenantGlobalById(tenantsGlobales, actorScope.tenantGlobalId);
    return match ? adminEntityId(match) : actorScope.tenantGlobalId;
  }, [actorScope.tenantGlobalId, tenantsGlobales]);

  const activeTenantGlobalId = resolvedActorTenantGlobalId ?? selectedTenantGlobalId;

  const activeTenant = findTenantGlobalById(tenantsGlobales, activeTenantGlobalId);

  const activeTenantLabel = resolvedActorTenantGlobalId
    ? (activeTenant?.razon_social ?? activeTenant?.titulo ?? 'Mi TenantGlobal')
    : (activeTenant?.razon_social ?? activeTenant?.titulo ?? null);


  const tenantsGlobalesDelSa = useMemo(
    () => (selectedSuperAdminId
      ? tenantsGlobales.filter((tg) => tgSuperAdminMap[adminEntityId(tg)]?.id === selectedSuperAdminId)
      : []),
    [tenantsGlobales, tgSuperAdminMap, selectedSuperAdminId],
  );

  const selectorValor = selectedTenantGlobalId
    ? `TG:${selectedTenantGlobalId}`
    : selectedSuperAdminId ? `SA:${selectedSuperAdminId}` : '';

  const handleSelectorMultinivel = (valor: string): void => {
    const [tipo, ...resto] = valor.split(':');
    const id = resto.join(':');
    if (tipo === 'SA') {
      setSelectedSuperAdminId(id);
      setSelectedTenantGlobalId(null);
      return;
    }
    setSelectedTenantGlobalId(id);
    setSelectedSuperAdminId(tgSuperAdminMap[id]?.id ?? null);
  };


  const getUsuarioNombre = (u: DashboardUser): string => {
    const perfil = u?.perfil;
    return perfil?.nombreCompleto
      || [perfil?.nombre, perfil?.apellido].filter(Boolean).join(' ')
      || String(u?.nombre || u?.name || '-');
  };


  const getUsuarioRol = (u: DashboardUser): string => {
    return String(u?.rolInfo?.nombre || u?.rol || u?.role || '-');
  };


  const getUsuarioPerfil = (u: DashboardUser): string => {
    const perfil = u?.perfil;
    if (!perfil) return 'Sin perfil';
    const labels: Record<string, string> = {
      SUPER_ADMIN: 'SuperAdmin',
      TENANT_GLOBAL: 'TenantGlobal',
      TENANT_CORPORATIVO: 'Corporativo',
      CLIENTE: 'Cliente',
    };
    const tipo = String(perfil.tipo || '').toUpperCase();
    return [labels[tipo] || 'Perfil', perfil.cargo || perfil.cc].filter(Boolean).join(' | ');
  };


  const getUltimaConexion = (u: DashboardUser): string => {
    const raw = String(u?.tiempoSesion || '').trim();
    if (!raw) return 'Sin registro';
    const fecha = new Date(raw);
    if (Number.isNaN(fecha.getTime())) return 'Sin registro';
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'America/Bogota',
    }).format(fecha);
  };


  // ── Efectos: socket de paleta ─────────────────────────────────────────────
  useEffect(() => {
    const handler = (data: { colores?: Partial<ColoresPaleta> }): void => {
      if (!data?.colores) return;
      const nuevos = fusionarColoresApp(data.colores as Partial<ColoresApp>);
      setPaletaColores(nuevos);
      aplicarPaletaEnApp(nuevos as ColoresPaleta);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    socketListeners.onPaletaColoresActualizada(handler as any);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { socketCleanup.offPaletaColoresActualizada(handler as any); };
  }, []);


  useEffect(() => {
    void (async () => {
      try {
        const res = await obtenerColoresPublico();
        setPaletaColores(fusionarColoresApp(res?.colores));
      } catch {
        /* defaults */
      }
    })();
  }, []);


  // ── Efectos: usuarios ─────────────────────────────────────────────────────
  // ── Efectos: tenants ──────────────────────────────────────────────────────
  // Marca la carga de tenants durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([mostrarSeccionMultinivel], () => { if (mostrarSeccionMultinivel) setLoadingTenants(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!mostrarSeccionMultinivel) return;
    getJerarquiaUsuarios()
      .then((res) => {
        // Incluye sub-TenantGlobals y los SuperAdmin con corporativo asociado aunque no tengan TG.
        const nodos: TenantGlobalNode[] = [];
        const recoger = (lista: TenantGlobalNode[]): void => lista.forEach((n) => {
          nodos.push(n);
          recoger(n.subTenantGlobales ?? []);
        });
        recoger(res?.tenantsGlobales ?? []);

        const lista: TenantGlobalInfo[] = nodos
          .map((tg) => tg.tenantGlobal)
          .filter((tg): tg is TenantGlobalInfo => tg !== null)
          .map(normalizeTenantGlobalInfo);
        setTenantsGlobales(lista);

        const etiquetaSa = (sa: { iud: string; codigoJerarquia?: string | null; corporativoPerfil?: { razon_social?: string | null; titulo?: string | null } | null }): string =>
          sa.corporativoPerfil?.razon_social ?? sa.corporativoPerfil?.titulo ?? `SuperAdmin ${sa.codigoJerarquia ?? sa.iud}`;
        const mapa: Record<string, { id: string; label: string }> = {};
        const sas = new Map<string, { id: string; label: string }>();
        nodos.forEach((nodo) => {
          const sa = nodo.tenantSuperAdmin;
          if (!sa?.iud) return;
          const entrada = { id: sa.iud, label: etiquetaSa(sa) };
          sas.set(sa.iud, entrada);
          if (nodo.tenantGlobal) mapa[adminEntityId(nodo.tenantGlobal)] = entrada;
        });
        (res?.tenantSuperTenantsSinCorporativoEnCounter ?? []).forEach((sa) => {
          if (sa?.iud && !sas.has(sa.iud)) sas.set(sa.iud, { id: sa.iud, label: etiquetaSa(sa) });
        });
        setTgSuperAdminMap(mapa);
        setSuperAdminsLista([...sas.values()]);
      })
      .catch(() => undefined)
      .finally(() => setLoadingTenants(false));
  }, [mostrarSeccionMultinivel]);


  // Sin tenant activo se restablece el alcance por defecto; con tenant se marca la carga (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([activeTenantGlobalId, recargaAlcance], () => {
    if (!activeTenantGlobalId) { setModoReferir('TODOS'); setAlcanceMultinivel('VER'); setLoadingParametrizacion(false); return; }
    setLoadingParametrizacion(true);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!activeTenantGlobalId) return;
    // Si se elige otro TenantGlobal antes de responder, la respuesta del anterior se descarta.
    let vigente = true;
    getGovernanceParametrizacionGlobal(activeTenantGlobalId)
      .then((res) => {
        if (!vigente) return;
        setModoReferir(res?.parametrizacion?.modoReferir ?? 'TODOS');
        setAlcanceMultinivel(res?.parametrizacion?.alcanceMultinivel ?? 'VER');
      })
      // Ante un fallo se asume el alcance más restrictivo.
      .catch(() => { if (vigente) { setModoReferir('TODOS'); setAlcanceMultinivel('VER'); } })
      .finally(() => { if (vigente) setLoadingParametrizacion(false); });
    return () => { vigente = false; };
  }, [activeTenantGlobalId, recargaAlcance]);


  // Tiempo real: si cambia el alcance de algún tenant, se relee el del tenant activo (botones al instante).
  useNivelesReferidoRealtime(() => setRecargaAlcance((n) => n + 1), ['alcance']);


  // ── Usuarios: handlers ────────────────────────────────────────────────────
  /** Pinta la respuesta del listado: usuarios y capacidades de cierre de sesiones. */
  const aplicarUsuarios = (res: unknown): void => {
    const respuesta = res as RespuestaListadoUsuarios | null | undefined;
    const list = respuesta?.data ?? respuesta?.usuarios ?? (Array.isArray(res) ? res : []);
    const capacidad = respuesta?.capacidades?.cerrarSesionesUsuarios;
    const capacidadParametrizar = respuesta?.capacidades?.parametrizarCierreSesionesUsuarios;
    setCapacidadCerrarSesiones({
      permitido: capacidad?.permitido === true,
      alcance: capacidad?.alcance === 'GLOBAL' || capacidad?.alcance === 'RAMA'
        ? capacidad.alcance
        : null,
      tenantSuperAdminId: String(capacidad?.tenantSuperAdminId || '').trim() || null,
      politicaCodigo: String(capacidad?.politicaCodigo || '').trim() || null,
    });
    setCapacidadParametrizarCierreSesiones({
      permitido: capacidadParametrizar?.permitido === true,
      alcance: capacidadParametrizar?.alcance === 'GLOBAL' || capacidadParametrizar?.alcance === 'TENANT_ACTUAL'
        ? capacidadParametrizar.alcance
        : null,
      tenantSuperAdminId: String(capacidadParametrizar?.tenantSuperAdminId || '').trim() || null,
      buttonId: String(capacidadParametrizar?.buttonId || USER_MANAGEMENT_ACTION_IDS.MANAGE_SESSION_CLOSURE_POLICY),
    });
    const normalizados = (Array.isArray(list) ? list : []).map((u: DashboardUser) => {
      const id = adminEntityId(u);
      return id ? { ...u, iud: id } : u;
    });
    setUsuarios(normalizados);
  };

  // La política de cierre de sesiones define qué acciones se ofrecen: se vuelve a pedir el listado sin
  // indicador de carga; si falla se conserva la tabla visible.
  useEventoRealtime('politicaCierreSesiones', () => {
    getRegistroListarRegistro().then(aplicarUsuarios).catch(() => { /* se conserva lo visible */ });
  });

  /** Lee el listado; quien la invoque decide si marca `usuariosLoading` antes. */
  const leerUsuarios = (): Promise<void> => getRegistroListarRegistro()
    .then(aplicarUsuarios)
    .catch(() => {
      setCapacidadCerrarSesiones({
        permitido: false,
        alcance: null,
        tenantSuperAdminId: null,
        politicaCodigo: null,
      });
      setCapacidadParametrizarCierreSesiones({
        permitido: false,
        alcance: null,
        tenantSuperAdminId: null,
        buttonId: USER_MANAGEMENT_ACTION_IDS.MANAGE_SESSION_CLOSURE_POLICY,
      });
      toast.error('Error cargando usuarios');
    })
    .finally(() => { setUsuariosLoading(false); });

  /** Recarga marcando `usuariosLoading` (acciones). */
  const loadUsuarios = (): Promise<void> => {
    setUsuariosLoading(true);
    return leerUsuarios();
  };

  // Cuando presencia informa una conexion/desconexion, vuelve a consultar la
  // fecha persistida por el backend para no dejar una hora anterior en tabla.
  useAjustarAlCambiar([onlineUsersSignature], () => setUsuariosLoading(true), { incluirMontaje: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- leerUsuarios se recrea en cada render y la consulta solo debe repetirse al cambiar la firma de presencia
  useEffect(() => { void leerUsuarios(); }, [onlineUsersSignature]);


  const filteredUsuarios = useMemo(() => {
    const q = usuarioSearch.trim().toLowerCase();
    if (!q) return usuarios;
    return usuarios.filter((u) => (
      String(u?.nombre || u?.name || '').toLowerCase().includes(q)
      || String(u?.correo || u?.email || '').toLowerCase().includes(q)
      || getUsuarioRol(u).toLowerCase().includes(q)
      || getUsuarioPerfil(u).toLowerCase().includes(q)
    ));
  }, [usuarioSearch, usuarios]);


  /** Buscar vuelve siempre a la primera página. */
  const buscarUsuarios = (texto: string): void => {
    setUsuarioSearch(texto);
    setUsuariosPagina(1);
  };

  const cambiarUsuariosPorPagina = (tamano: number): void => {
    setUsuariosPorPagina(tamano);
    setUsuariosPagina(1);
  };

  const paginaUsuarios = paginarFilas(filteredUsuarios, usuariosPagina, usuariosPorPagina);

  const usuariosOnlineCount = useMemo(
    () => usuarios.reduce((total, usuario) => {
      const id = adminEntityId(usuario).trim().toLowerCase();
      const correo = String(usuario?.correo || usuario?.email || '').trim().toLowerCase();
      return total + (onlineUserKeys.has(id) || onlineUserKeys.has(correo) ? 1 : 0);
    }, 0),
    [usuarios, onlineUserKeys],
  );


  const openEditUser = (u: DashboardUser): void => {
    setEditingUser(u);
    setUserEditForm({
      correo: String(u?.correo || u?.email || ''),
      password: '',
      rol: String(u?.rol || ''),
      passwordCambioProgramado: Boolean(u?.passwordCambioProgramado),
      passwordCambioDias: String(u?.passwordCambioDias || 30),
    });
  };

  const closeEditUser = (): void => {
    setEditingUser(null);
    setUserEditForm({ correo: '', password: '', rol: '', passwordCambioProgramado: false, passwordCambioDias: '30' });
  };


  const handleSaveUser = async (correoConfirmado = false): Promise<void> => {
    if (!editingUser) return;
    const id = adminEntityId(editingUser);
    if (!id) { toast.error('Sin ID de usuario'); return; }
    const correoOriginal = String(editingUser?.correo || editingUser?.email || '').trim().toLowerCase();
    const correoNuevo = userEditForm.correo.trim().toLowerCase();
    const correoCambiado = Boolean(correoNuevo) && correoNuevo !== correoOriginal;
    if (correoCambiado && !correoConfirmado) { setEmailChangeConfirmOpen(true); return; }
    const body: Record<string, unknown> = {};
    // Solo viaja lo que cambió: reenviar el vencimiento sin cambios reiniciaba el plazo en el servidor.
    if (correoCambiado) body.correo = userEditForm.correo;
    if (userEditForm.password) body.password = userEditForm.password;
    const cambioVencimiento = userEditForm.passwordCambioProgramado !== Boolean(editingUser.passwordCambioProgramado)
      || (userEditForm.passwordCambioProgramado
        && userEditForm.passwordCambioDias !== String(editingUser.passwordCambioDias || 30));
    if (cambioVencimiento) body.passwordCambioProgramado = userEditForm.passwordCambioProgramado;
    if (cambioVencimiento && userEditForm.passwordCambioProgramado) {
      const dias = Number(userEditForm.passwordCambioDias);
      if (!Number.isInteger(dias) || dias < 1 || dias > 3650) {
        toast.error('El plazo debe estar entre 1 y 3650 días.');
        return;
      }
      body.passwordCambioDias = dias;
    }
    if (!Object.keys(body).length) { toast.info('No hay cambios que guardar.'); closeEditUser(); return; }
    setUserEditSaving(true);
    try {
      await putSeguridadPruebasActualizarRegistro(id, body);
      setUsuarios((prev) => prev.map((u) => (
        sameAdminEntityId(u, id) ? { ...u, ...body, iud: adminEntityId(u) || id } : u
      )));
      toast.warning(correoCambiado
        ? 'Correo modificado. El cambio quedó registrado en auditoría y requiere verificación.'
        : 'Usuario actualizado');
      closeEditUser();
    } catch (error: unknown) { toast.error(String((error as Error)?.message || 'Error al actualizar')); }
    finally { setUserEditSaving(false); }
  };


  const openEmailHistory = async (usuario: DashboardUser): Promise<void> => {
    const id = adminEntityId(usuario);
    if (!id) return;
    setHistoryUser(usuario); setEmailHistory([]); setEmailHistoryLoading(true);
    try {
      const res = await getRegistroAdminUsuariosHistorialCorreo(id);
      setEmailHistory(Array.isArray(res?.historial) ? res.historial : []);
    } catch (error: unknown) { toast.error(String((error as Error)?.message || 'No se pudo cargar el historial.')); }
    finally { setEmailHistoryLoading(false); }
  };


  const handleSendPasswordEmail = async (): Promise<void> => {
    if (!editingUser) return;
    const id = adminEntityId(editingUser);
    if (!id) { toast.error('Sin ID de usuario'); return; }
    setPasswordEmailSending(true);
    try {
      const res = await postRegistroAdminUsuariosEnviarCambioPassword(id);
      toast.success(String(res?.msg || 'Correo de cambio de contraseña enviado.'));
    } catch (error: unknown) {
      toast.error(String((error as Error)?.message || 'No se pudo enviar el correo.'));
    } finally {
      setPasswordEmailSending(false);
    }
  };


  const abrirCaducidadPassword = async (): Promise<void> => {
    setCaducidadOpen(true);
    setCaducidadLoading(true);
    try {
      const res = await getRegistroAdminPasswordCaducidadTipos();
      setTiposCaducidad(Array.isArray(res?.data) ? res.data : []);
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No se pudieron cargar los tipos de caducidad.');
    } finally { setCaducidadLoading(false); }
  };


  const guardarTipoCaducidad = async (): Promise<void> => {
    const codigo = String(caducidadForm.codigo || caducidadForm.nombre).trim().toUpperCase().replace(/\s+/g, '_');
    const dias = Number(caducidadForm.duracionDias);
    if (!caducidadForm.nombre.trim() || !codigo || !Number.isInteger(dias) || dias < 1) {
      toast.error('Indica nombre, código y duración válida.'); return;
    }
    setCaducidadSaving(true);
    try {
      await putRegistroAdminPasswordCaducidadTipos(codigo, caducidadForm, dias);
      const res = await getRegistroAdminPasswordCaducidadTipos();
      setTiposCaducidad(Array.isArray(res?.data) ? res.data : []);
      setTipoCaducidadCodigo(codigo);
      toast.success('Tipo de caducidad guardado.');
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo guardar el tipo.'); }
    finally { setCaducidadSaving(false); }
  };


  const aplicarCaducidadUsuarios = async (): Promise<void> => {
    if (!caducidadUsuarios.length) { toast.error('Selecciona al menos un usuario.'); return; }
    setCaducidadSaving(true);
    try {
      const res = await postRegistroAdminPasswordCaducidadAsignar(caducidadUsuarios, tipoCaducidadCodigo);
      toast.success(res?.msg || 'Caducidad aplicada y auditada.');
      setCaducidadOpen(false);
      setCaducidadUsuarios([]);
      await loadUsuarios();
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo aplicar la caducidad.'); }
    finally { setCaducidadSaving(false); }
  };


  const handleDeleteUser = async (): Promise<void> => {
    const usuario = deleteCandidate;
    if (!usuario) return;
    const id = adminEntityId(usuario);
    if (!id) { toast.error('Sin ID de usuario'); return; }
    if (sameAdminEntityId(user, id)) {
      toast.error('No puedes eliminar tu propio usuario.');
      return;
    }
    setDeletingUserId(id);
    try {
      const res = await deleteRegistroAdminUsuariosDefinitivo(id);
      setUsuarios((prev) => prev.filter((item) => !sameAdminEntityId(item, id)));
      toast.success(String(res?.msg || 'Usuario eliminado definitivamente.'));
      setDeleteCandidate(null);
    } catch (error: unknown) {
      toast.error(String((error as Error)?.message || 'No se pudo eliminar el usuario.'));
    } finally {
      setDeletingUserId(null);
    }
  };


  const handleCloseUserSession = async (): Promise<void> => {
    const usuario = sessionCloseCandidate;
    if (!usuario) return;
    const id = adminEntityId(usuario);
    if (!id) { toast.error('Sin ID de usuario'); return; }
    if (sameAdminEntityId(user, id)) {
      toast.error('No puedes cerrar tu propia sesión desde esta acción.');
      return;
    }
    setClosingSessionUserId(id);
    try {
      const res = await postRegistroAdminUsuariosCerrarSesion(id);
      toast.success(String(res?.msg || 'Las sesiones del usuario fueron cerradas.'));
      setSessionCloseCandidate(null);
    } catch (error: unknown) {
      toast.error(String((error as Error)?.message || 'No se pudo cerrar la sesión del usuario.'));
    } finally {
      setClosingSessionUserId(null);
    }
  };


  // ── Modo referir ──────────────────────────────────────────────────────────
  const saveModoReferir = async (modo: 'TODOS' | 'SELECCION' | 'INHABILITADO'): Promise<void> => {
    if (!activeTenantGlobalId) return;
    setSavingModoReferir(true);
    try {
      const res = await putGovernanceParametrizacionGlobal(activeTenantGlobalId, modo);
      setModoReferir(res?.parametrizacion?.modoReferir ?? modo);
      toast.success('Configuracion de referidos actualizada.');
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo guardar el modo de referidos.'); }
    finally { setSavingModoReferir(false); }
  };


  const saveAlcanceMultinivel = async (): Promise<void> => {
    if (!activeTenantGlobalId) return;
    setSavingAlcance(true);
    try {
      const res = await putGovernanceParametrizacionGlobal2(activeTenantGlobalId, alcanceDraft);
      setAlcanceMultinivel(res?.parametrizacion?.alcanceMultinivel ?? alcanceDraft);
      setAlcanceDialogOpen(false);
      toast.success('Alcance del TenantGlobal actualizado.');
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo guardar el alcance.'); }
    finally { setSavingAlcance(false); }
  };


  // ── Paleta: abrir modal y cargar datos ────────────────────────────────────
  const abrirModalPaleta = async (): Promise<void> => {
    setPaletaModalOpen(true);
    setPaletaLoading(true);
    try {
      const res = await obtenerColoresPublico();
      setPaletaColores(fusionarColoresApp(res?.colores));
    } catch { toast.error('No se pudo cargar los colores actuales.'); }
    finally { setPaletaLoading(false); }
  };


  const cerrarModalPaleta = (): void => { setPaletaModalOpen(false); };


  // Previsualiza en vivo sin guardar
  /** Valor actual de un color (cadena vacía si es opcional y no está definido). */
  const valorDe = (key: keyof PaletaColores): string => paletaColores[key] || '';


  const handleColorChange = (key: keyof PaletaColores, value: string): void => {
    const nuevos = { ...paletaColores, [key]: value };
    setPaletaColores(nuevos);
    aplicarPaletaEnApp(nuevos as ColoresPaleta);
  };


  // ── Paleta: guardar ───────────────────────────────────────────────────────
  const guardarYActivarPaleta = async (): Promise<void> => {
    setPaletaSaving(true);
    try {
      await guardarColoresApp(paletaColores);
      aplicarPaletaEnApp(fusionarColoresApp(paletaColores) as ColoresPaleta);
      toast.success('Colores guardados y aplicados en toda la app.');
      cerrarModalPaleta();
    } catch (error: unknown) { toast.error((error as Error)?.message || 'No se pudo guardar los colores.'); }
    finally { setPaletaSaving(false); }
  };


  const abrirTextoDashboard = (): void => {
    setTextoDashboardDraft(textoDashboard);
    setTextoDashboardOpen(true);
  };


  const guardarTextoDashboard = (): void => {
    const next = {
      titulo: textoDashboardDraft.titulo.trim() || DEFAULT_DASHBOARD_TEXT_CONFIG.titulo,
      descripcion: textoDashboardDraft.descripcion.trim() || DEFAULT_DASHBOARD_TEXT_CONFIG.descripcion,
    };
    setTextoDashboard(next);
    window.localStorage.setItem(DASHBOARD_TEXT_CONFIG_KEY, JSON.stringify(next));
    setTextoDashboardOpen(false);
    toast.success('Texto del dashboard actualizado.');
  };

  return {
    soloConsulta,
    tituloSoloConsulta,
    onlineUserKeys,
    esSuperAdmin,
    mostrarSeccionMultinivel,
    activeTenantGlobalId,
    activeTenantLabel,
    tenantsGlobalesDelSa,
    selectorValor,
    handleSelectorMultinivel,
    getUsuarioNombre,
    getUsuarioRol,
    getUsuarioPerfil,
    getUltimaConexion,
    loadUsuarios,
    filteredUsuarios,
    paginaUsuarios,
    usuariosPorPagina,
    setUsuariosPagina,
    cambiarUsuariosPorPagina,
    buscarUsuarios,
    usuariosModalOpen,
    setUsuariosModalOpen,
    usuariosOnlineCount,
    openEditUser,
    closeEditUser,
    handleSaveUser,
    openEmailHistory,
    handleSendPasswordEmail,
    abrirCaducidadPassword,
    guardarTipoCaducidad,
    aplicarCaducidadUsuarios,
    handleDeleteUser,
    handleCloseUserSession,
    saveModoReferir,
    saveAlcanceMultinivel,
    abrirModalPaleta,
    cerrarModalPaleta,
    valorDe,
    handleColorChange,
    guardarYActivarPaleta,
    abrirTextoDashboard,
    guardarTextoDashboard,
    usuarios,
    usuariosLoading,
    usuarioSearch,
    setUsuarioSearch,
    editingUser,
    userEditSaving,
    passwordEmailSending,
    emailChangeConfirmOpen,
    setEmailChangeConfirmOpen,
    historyUser,
    setHistoryUser,
    emailHistory,
    emailHistoryLoading,
    caducidadOpen,
    setCaducidadOpen,
    caducidadLoading,
    caducidadSaving,
    tiposCaducidad,
    tipoCaducidadCodigo,
    setTipoCaducidadCodigo,
    caducidadForm,
    setCaducidadForm,
    caducidadUsuarios,
    setCaducidadUsuarios,
    deletingUserId,
    deleteCandidate,
    setDeleteCandidate,
    sessionCloseCandidate,
    setSessionCloseCandidate,
    closingSessionUserId,
    parametrizacionCierreOpen,
    setParametrizacionCierreOpen,
    perfilesOpen,
    setPerfilesOpen,
    capacidadCerrarSesiones,
    capacidadParametrizarCierreSesiones,
    userEditForm,
    setUserEditForm,
    tenantsGlobales,
    loadingTenants,
    selectedTenantGlobalId,
    setSelectedTenantGlobalId,
    modoReferir,
    alcanceMultinivel,
    setRecargaAlcance,
    alcanceDialogOpen,
    setAlcanceDialogOpen,
    alcanceDraft,
    setAlcanceDraft,
    savingAlcance,
    tgSuperAdminMap,
    superAdminsLista,
    selectedSuperAdminId,
    setSelectedSuperAdminId,
    loadingParametrizacion,
    savingModoReferir,
    paletaModalOpen,
    ayudaPaletaOpen,
    setAyudaPaletaOpen,
    paletaColores,
    paletaLoading,
    paletaSaving,
    textoDashboard,
    textoDashboardDraft,
    setTextoDashboardDraft,
    textoDashboardOpen,
    setTextoDashboardOpen,
    user,
  };
}

/** Forma del ctx y acciones que devuelve `useDashboard` (la usan los componentes de sección). */
export type DashboardEstado = ReturnType<typeof useDashboard>;
