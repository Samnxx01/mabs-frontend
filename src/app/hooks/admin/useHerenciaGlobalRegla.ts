import { useCatalogosHerenciaGlobal } from './useCatalogosHerenciaGlobal';
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import { useCambiosHerenciaGlobal } from '@/app/hooks/gobernanza/useCambiosHerenciaGlobal';
import { postApi, deleteApi } from '@/app/services/admin/herenciaGlobalReglaService';
import type { AsignacionUsuario, UsuarioTenantGlobal } from '@/app/types/herenciaGlobalRegla';

const mensajeError = (error: unknown, porDefecto: string): string =>
  (error as { message?: string })?.message || porDefecto;

export function useHerenciaGlobalRegla() {
  const [tenantId, setTenantId] = useState('');
  const [modo, setModo] = useState<'TENANT' | 'USUARIO'>('TENANT');
  const [usuarioId, setUsuarioId] = useState('');
  const [vistasSel, setVistasSel] = useState<Set<string>>(new Set());
  const [accionesSel, setAccionesSel] = useState<Set<string>>(new Set());
  const [busqueda, setBusqueda] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { tenants, catalogo, loadingTenants, loadingCatalogo, cargarCatalogo } = useCatalogosHerenciaGlobal(tenantId, setTenantId);
  const seleccionActual = useRef({ tenantId, modo, usuarioId });
  seleccionActual.current = { tenantId, modo, usuarioId };

  const usuarioActual = useMemo(
    () => catalogo?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null,
    [catalogo, usuarioId],
  );

  const aplicarSeleccionDe = useCallback((origen: { asignacion: AsignacionUsuario | null } | null) => {
    setVistasSel(new Set(origen?.asignacion?.vistas ?? []));
    setAccionesSel(new Set(origen?.asignacion?.acciones ?? []));
  }, []);

  // Asignacion que se esta editando: el marco del tenant o la del usuario elegido.
  const asignacionActual = modo === 'TENANT' ? (catalogo?.tenantAsignacion ?? null) : (usuarioActual?.asignacion ?? null);
  const habilitado = modo === 'TENANT' || Boolean(usuarioId);

  useEffect(() => {
    setUsuarioId('');
    aplicarSeleccionDe(null);
  }, [tenantId, aplicarSeleccionDe]);

  const tenantCatalogoId = catalogo?.tenantGlobal ?? '';
  useEffect(() => {
    setUsuarioId('');
    aplicarSeleccionDe(modo === 'TENANT' ? { asignacion: catalogo?.tenantAsignacion ?? null } : null);
    // Solo al cambiar de modo o al cargar otro tenant: un refresco por tiempo real no pisa la edicion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, tenantCatalogoId, aplicarSeleccionDe]);

  useCambiosHerenciaGlobal(tenantId, cargarCatalogo);

  const seleccionarUsuario = (usuario: UsuarioTenantGlobal): void => {
    setUsuarioId(usuario.id);
    aplicarSeleccionDe(usuario);
  };

  const alternar = (setter: Dispatch<SetStateAction<Set<string>>>, id: string): void => {
    setter((previo) => {
      const siguiente = new Set(previo);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  };

  const vistasVisibles = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const todas = catalogo?.vistas ?? [];
    if (!termino) return todas;
    return todas.filter((vista) => `${vista.name ?? ''} ${vista.path ?? ''}`.toLowerCase().includes(termino));
  }, [catalogo, busqueda]);

  const guardar = async (): Promise<void> => {
    if (!tenantId || !habilitado || saving || deleting) return;
    if (!vistasSel.size || !accionesSel.size) {
      toast.error('Selecciona al menos una vista y una acción.');
      return;
    }
    setSaving(true);
    try {
      await postApi(tenantId, modo, usuarioId, vistasSel, accionesSel);
      toast.success(modo === 'TENANT'
        ? 'Herencia global del tenant guardada correctamente.'
        : 'Herencia global guardada correctamente.');
      if (seleccionActual.current.tenantId !== tenantId) return;
      const data = await cargarCatalogo(tenantId);
      if (!data || seleccionActual.current.tenantId !== tenantId || seleccionActual.current.modo !== modo || seleccionActual.current.usuarioId !== usuarioId) return;
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      toast.error(mensajeError(error, 'No se pudo guardar la herencia global.'));
    } finally {
      setSaving(false);
    }
  };

  const desactivar = async (): Promise<void> => {
    const asignacion = asignacionActual;
    if (!asignacion || saving || deleting) return;
    if (!window.confirm(modo === 'TENANT'
      ? '¿Desactivar la herencia global de todo el tenant?'
      : '¿Desactivar la herencia global de este usuario?')) return;
    setDeleting(true);
    try {
      await deleteApi(asignacion);
      toast.success('Herencia global desactivada correctamente.');
      if (seleccionActual.current.tenantId !== tenantId) return;
      const data = await cargarCatalogo(tenantId);
      if (!data || seleccionActual.current.tenantId !== tenantId || seleccionActual.current.modo !== modo || seleccionActual.current.usuarioId !== usuarioId) return;
      aplicarSeleccionDe(modo === 'TENANT'
        ? { asignacion: data?.tenantAsignacion ?? null }
        : data?.usuarios.find((usuario) => usuario.id === usuarioId) ?? null);
    } catch (error) {
      toast.error(mensajeError(error, 'No se pudo desactivar la herencia global.'));
    } finally {
      setDeleting(false);
    }
  };

  const sinRegla = Boolean(catalogo) && catalogo?.reglaGlobal.total === 0;

  return {
    tenants,
    tenantId,
    setTenantId,
    catalogo,
    loadingTenants,
    loadingCatalogo,
    modo,
    setModo,
    usuarioId,
    vistasSel,
    setVistasSel,
    accionesSel,
    setAccionesSel,
    busqueda,
    setBusqueda,
    saving,
    deleting,
    usuarioActual,
    asignacionActual,
    habilitado,
    seleccionarUsuario,
    alternar,
    vistasVisibles,
    guardar,
    desactivar,
    sinRegla,
  };
}
