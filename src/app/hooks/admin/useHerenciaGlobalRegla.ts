import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import { useCambiosHerenciaGlobal } from '@/app/hooks/gobernanza/useCambiosHerenciaGlobal';
import { getCatalogo, getTenants, postApi, deleteApi } from '@/app/services/admin/herenciaGlobalReglaService';
import type { TenantGlobalOpcion, AsignacionUsuario, UsuarioTenantGlobal, CatalogoHerenciaGlobal } from '@/app/types/herenciaGlobalRegla';

const mensajeError = (error: unknown, porDefecto: string): string =>
  (error as { message?: string })?.message || porDefecto;

export function useHerenciaGlobalRegla() {
  const [tenants, setTenants] = useState<TenantGlobalOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [catalogo, setCatalogo] = useState<CatalogoHerenciaGlobal | null>(null);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [loadingCatalogo, setLoadingCatalogo] = useState(false);
  const [modo, setModo] = useState<'TENANT' | 'USUARIO'>('TENANT');
  const [usuarioId, setUsuarioId] = useState('');
  const [vistasSel, setVistasSel] = useState<Set<string>>(new Set());
  const [accionesSel, setAccionesSel] = useState<Set<string>>(new Set());
  const [busqueda, setBusqueda] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  const cargarCatalogo = useCallback(async (id: string): Promise<CatalogoHerenciaGlobal | null> => {
    if (!id) {
      setCatalogo(null);
      return null;
    }
    setLoadingCatalogo(true);
    try {
      const res = await getCatalogo(id);
      const data = (res?.data ?? null) as CatalogoHerenciaGlobal | null;
      setCatalogo(data);
      return data;
    } catch (error) {
      setCatalogo(null);
      toast.error(mensajeError(error, 'No se pudo cargar la regla global del tenant.'));
      return null;
    } finally {
      setLoadingCatalogo(false);
    }
  }, []);

  useEffect(() => {
    const cargar = async (): Promise<void> => {
      setLoadingTenants(true);
      try {
        const res = await getTenants();
        const lista = Array.isArray(res?.data) ? (res.data as TenantGlobalOpcion[]) : [];
        setTenants(lista);
        if (lista.length === 1) setTenantId(lista[0].id);
      } catch (error) {
        toast.error(mensajeError(error, 'No se pudieron cargar los tenant globales.'));
      } finally {
        setLoadingTenants(false);
      }
    };
    void cargar();
  }, []);

  useEffect(() => {
    setUsuarioId('');
    aplicarSeleccionDe(null);
    void cargarCatalogo(tenantId);
  }, [tenantId, cargarCatalogo, aplicarSeleccionDe]);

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
    if (!tenantId || !habilitado) return;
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
      const data = await cargarCatalogo(tenantId);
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
    if (!asignacion) return;
    if (!window.confirm(modo === 'TENANT'
      ? '¿Desactivar la herencia global de todo el tenant?'
      : '¿Desactivar la herencia global de este usuario?')) return;
    setDeleting(true);
    try {
      await deleteApi(asignacion);
      toast.success('Herencia global desactivada correctamente.');
      const data = await cargarCatalogo(tenantId);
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
