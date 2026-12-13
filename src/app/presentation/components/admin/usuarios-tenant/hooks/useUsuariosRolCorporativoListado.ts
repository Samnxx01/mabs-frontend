import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { listarUsuariosRolCorporativo, type ListadoUsuariosRolCorporativoResponse } from '@/app/services/tenantUsuariosService';
import { deactivateUser } from '@/app/services/adminService';
import { sincronizarLoteAfiliadosAdmin, sincronizarUsuarioAfiliadoAdmin } from '@/app/modules/afiliado-permisos/api/marco.api';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useUserPresence } from '@/app/realtime/useUserPresence';
import { contarUsuariosEnLinea } from '@/app/services/gobernanza/conteosGobernanza';
import {
  contarPendientesSync,
  filtrarUsuariosRolCorporativo,
  mensajeSyncUsuario,
} from '@/app/services/usuariosRolCorporativoVista';

/** Tiempo durante el cual se reutiliza el listado al reabrir el diálogo. */
const VIGENCIA_LISTADO_MS = 60_000;

/**
 * Estado, efectos y acciones del listado de usuarios con rol corporativo.
 * @param open Indica si el diálogo está abierto.
 * @returns Listado filtrado, conteos, selección, banderas de proceso y acciones.
 */
export function useUsuariosRolCorporativoListado(open: boolean) {
  const onlineUserKeys = useUserPresence(open);
  const [loading, setLoading] = useState(false);
  const [syncingLote, setSyncingLote] = useState(false);
  const [data, setData] = useState<ListadoUsuariosRolCorporativoResponse | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [syncingUsuarioId, setSyncingUsuarioId] = useState<string | null>(null);
  const [usuarioDetalleId, setUsuarioDetalleId] = useState<string | null>(null);
  const [usuarioSeleccionadoId, setUsuarioSeleccionadoId] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const ultimaCargaRef = useRef(0);
  const cargar = useCallback(async () => {
    ultimaCargaRef.current = Date.now();
    setLoading(true);
    try {
      setData(await listarUsuariosRolCorporativo());
    } catch (err: unknown) {
      // Un fallo no cuenta como carga reciente: reabrir vuelve a intentarlo.
      ultimaCargaRef.current = 0;
      toast.error(err instanceof Error ? err.message : 'Error al cargar usuarios');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Al cerrar se limpian búsqueda y selección durante el render (no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (!open) {
      setBusqueda('');
      setUsuarioDetalleId(null);
      setUsuarioSeleccionadoId(null);
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;
    // Evita recargar al reabrir el modal.
    if (Date.now() - ultimaCargaRef.current < VIGENCIA_LISTADO_MS) return;
    void cargar();
  }, [open, cargar]);

  const filtrados = useMemo(
    () => filtrarUsuariosRolCorporativo(data?.usuarios ?? [], busqueda),
    [data?.usuarios, busqueda],
  );

  const pendientesCount = useMemo(() => contarPendientesSync(data?.usuarios ?? []), [data?.usuarios]);

  const onlineCount = useMemo(
    () => contarUsuariosEnLinea(data?.usuarios ?? [], onlineUserKeys, resolveEntityPublicId),
    [data?.usuarios, onlineUserKeys],
  );

  const usuarioSeleccionado = useMemo(
    () => filtrados.find((u) => resolveEntityPublicId(u) === usuarioSeleccionadoId) ?? null,
    [filtrados, usuarioSeleccionadoId],
  );

  // Con un único resultado se preselecciona, sin pisar una selección previa.
  useAjustarAlCambiar([open, filtrados], () => {
    if (!open || filtrados.length !== 1) return;
    const unico = resolveEntityPublicId(filtrados[0]);
    setUsuarioSeleccionadoId((prev) => prev ?? unico);
  }, { incluirMontaje: true });

  /** Marca o desmarca la fila indicada. */
  const alternarSeleccion = (uid: string): void => {
    setUsuarioSeleccionadoId(usuarioSeleccionadoId === uid ? null : uid);
  };

  /** Abre o cierra el detalle de herencia de la fila indicada. */
  const alternarDetalle = (uid: string): void => {
    setUsuarioDetalleId(usuarioDetalleId === uid ? null : uid);
  };

  /** Desactiva el usuario seleccionado y recarga el listado. */
  const eliminarSeleccionado = async () => {
    const id = normalizePublicIdForApi(usuarioSeleccionadoId);
    if (!id) return;
    setEliminando(true);
    try {
      await deactivateUser(id);
      toast.success('Usuario desactivado');
      setUsuarioSeleccionadoId(null);
      setUsuarioDetalleId(null);
      await cargar();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al desactivar usuario');
    } finally {
      setEliminando(false);
    }
  };

  /** Aplica el marco de afiliado a un usuario y muestra su herencia. */
  const sincronizarUsuario = async (usuarioId: string) => {
    const normId = normalizePublicIdForApi(usuarioId);
    setSyncingUsuarioId(normId);
    try {
      const res = await sincronizarUsuarioAfiliadoAdmin(normId);
      const hc = res?.herenciaCliente;
      toast.success(mensajeSyncUsuario(res?.msg, hc?.herencia?.id));
      await cargar();
      if (hc) setUsuarioDetalleId(normId);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'No se pudo sincronizar el usuario');
    } finally {
      setSyncingUsuarioId(null);
    }
  };

  /** Sincroniza hasta 100 afiliados pendientes. */
  const sincronizarLote = async () => {
    setSyncingLote(true);
    try {
      const res = await sincronizarLoteAfiliadosAdmin(100);
      const r = res?.resultado;
      toast.success(
        res?.msg || `Lote: ${r?.procesados ?? 0} sincronizados, ${r?.omitidos ?? 0} omitidos`,
      );
      await cargar();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al sincronizar lote');
    } finally {
      setSyncingLote(false);
    }
  };

  return {
    onlineUserKeys,
    onlineCount,
    data,
    loading,
    cargar,
    busqueda,
    setBusqueda,
    filtrados,
    pendientesCount,
    usuarioSeleccionado,
    usuarioSeleccionadoId,
    alternarSeleccion,
    usuarioDetalleId,
    alternarDetalle,
    syncingUsuarioId,
    syncingLote,
    sincronizarUsuario,
    sincronizarLote,
    eliminando,
    eliminarSeleccionado,
  };
}
