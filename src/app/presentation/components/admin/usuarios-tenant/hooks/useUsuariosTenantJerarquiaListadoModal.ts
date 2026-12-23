import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getJerarquiaUsuarios, type JerarquiaEvaluacionUsuarios } from '@/app/services/tenantUsuariosService';
import { ordenarUsuariosComoArbol, type FilaEnArbol } from '@/app/services/gobernanza/usuariosArbolPrincipal';
import { buildUsuariosSaTgTcDesdeJerarquia, type NivelJerarquiaTenant, type UsuarioJerarquiaNivelRow } from '@/app/presentation/utils/jerarquiaUsuariosFlatten';
import { useUserPresence } from '@/app/realtime/useUserPresence';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { type EstadoListado, filtrarUsuarios, UsuariosTenantJerarquiaListadoModalProps } from './usuariosTenantJerarquiaListadoModalTipos';

/**
 * Estado, efectos y acciones de UsuariosTenantJerarquiaListadoModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useUsuariosTenantJerarquiaListadoModal(props: UsuariosTenantJerarquiaListadoModalProps) {
  const { open } = props;

  const onlineUserIds = useUserPresence(open);

  const [loading, setLoading] = useState(false);

  const [estado, setEstado] = useState<EstadoListado>('activos');
  const [busqueda, setBusqueda] = useState('');

  const [tab, setTab] = useState<'todos' | NivelJerarquiaTenant>('todos');

  const [sa, setSa] = useState<UsuarioJerarquiaNivelRow[]>([]);

  const [tg, setTg] = useState<UsuarioJerarquiaNivelRow[]>([]);

  const [tc, setTc] = useState<UsuarioJerarquiaNivelRow[]>([]);

  const [mensajeAlcance, setMensajeAlcance] = useState('');

  const [scope, setScope] = useState<string | null>(null);

  const [resumenCounters, setResumenCounters] = useState<{
    sa: number;
    tg: number;
    tc: number;
    total: number;
    entidadesEnCounters?: { total: number };
  } | null>(null);

  const [jerarquiaEvaluacion, setJerarquiaEvaluacion] = useState<JerarquiaEvaluacionUsuarios | null>(null);


  const ultimaCargaRef = useRef(0);

  const cargar = useCallback(async () => {
    ultimaCargaRef.current = Date.now();
    setLoading(true);
    try {
      const jerarquia = await getJerarquiaUsuarios({ useAuth: true, incluirInactivos: true, forceRefresh: true });
      const data = buildUsuariosSaTgTcDesdeJerarquia(jerarquia);
      setSa(data.sa);
      setTg(data.tg);
      setTc(data.tc);
      setMensajeAlcance(data.meta.mensajeAlcance);
      setScope(data.meta.scope);
      setResumenCounters(data.meta.resumenCounters ?? null);
      setJerarquiaEvaluacion(data.meta.jerarquiaEvaluacion ?? null);
    } catch (err: unknown) {
      // Un fallo no cuenta como carga reciente: reabrir vuelve a intentarlo.
      ultimaCargaRef.current = 0;
      toast.error(err instanceof Error ? err.message : 'Error al cargar usuarios');
      setSa([]);
      setTg([]);
      setTc([]);
      setResumenCounters(null);
      setJerarquiaEvaluacion(null);
    } finally {
      setLoading(false);
    }
  }, []);


  // Al cerrar se limpian búsqueda y pestaña durante el render (no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (!open) {
      setEstado('activos');
      setBusqueda('');
      setTab('todos');
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;
    // Evita recargar al reabrir el modal: reutiliza los datos si se cargaron hace menos de 60 s.
    if (Date.now() - ultimaCargaRef.current < 60_000) return;
    ultimaCargaRef.current = Date.now();
    void cargar();
  }, [open, cargar]);


  const todos = useMemo(() => {
    const porIud = new Map<string, UsuarioJerarquiaNivelRow>();
    for (const u of [...sa, ...tg, ...tc]) {
      porIud.set(u.iud, u);
    }
    return [...porIud.values()];
  }, [sa, tg, tc]);


  const filtradosSa = useMemo(() => filtrarUsuarios(sa, busqueda, estado), [sa, busqueda, estado]);

  const filtradosTg = useMemo(() => filtrarUsuarios(tg, busqueda, estado), [tg, busqueda, estado]);

  const filtradosTc = useMemo(() => filtrarUsuarios(tc, busqueda, estado), [tc, busqueda, estado]);

  const filtradosTodos = useMemo(() => filtrarUsuarios(todos, busqueda, estado), [todos, busqueda, estado]);


  const badgeSa = filtradosSa.length;

  const badgeTg = filtradosTg.length;

  const badgeTc = filtradosTc.length;

  const badgeTotal = filtradosTodos.length;

  const onlineVisibleCount = useMemo(
    () => filtradosTodos.reduce((total, usuario) => total + (
      onlineUserIds.has(String(usuario.iud).trim().toLowerCase())
      || onlineUserIds.has(String(usuario.correo).trim().toLowerCase())
        ? 1
        : 0
    ), 0),
    [filtradosTodos, onlineUserIds],
  );


  // Cada lista se muestra como árbol: el usuario bajo el principal del que cuelga.
  const listasPorTab: Record<'todos' | NivelJerarquiaTenant, FilaEnArbol<UsuarioJerarquiaNivelRow>[]> = useMemo(() => ({
    todos: ordenarUsuariosComoArbol(filtradosTodos),
    SA: ordenarUsuariosComoArbol(filtradosSa),
    TG: ordenarUsuariosComoArbol(filtradosTg),
    TC: ordenarUsuariosComoArbol(filtradosTc),
  }), [filtradosTodos, filtradosSa, filtradosTg, filtradosTc]);

  return {
    onlineUserIds,
    cargar,
    todos,
    badgeSa,
    badgeTg,
    badgeTc,
    badgeTotal,
    onlineVisibleCount,
    filtradosSa,
    filtradosTg,
    filtradosTc,
    filtradosTodos,
    listasPorTab,
    loading,
    busqueda,
    setBusqueda,
    estado, setEstado,
    tab,
    setTab,
    mensajeAlcance,
    scope,
    resumenCounters,
    jerarquiaEvaluacion,
  };
}
