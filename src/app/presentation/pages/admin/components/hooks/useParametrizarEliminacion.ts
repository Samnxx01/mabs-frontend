// Estado y acciones del diálogo "Parametrizar eliminación".
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { perfilesUsuariosService, type RolEliminacion, type TenantEliminacion } from '@/app/services/perfilesUsuariosService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

export const clave = (rol: Pick<RolEliminacion, 'id' | 'fuente'>) => `${rol.fuente}:${rol.id}`;

/**
 * Permisos de eliminación por tenant y rol.
 * @param p.open Dispara la carga de tenants. @param p.onChanged Aviso tras guardar.
 */
export function useParametrizarEliminacion({ open, onChanged }: { open: boolean; onChanged: () => void }) {
  const [tenants, setTenants] = useState<TenantEliminacion[]>([]);
  const [tenantKey, setTenantKey] = useState('');
  const [roles, setRoles] = useState<RolEliminacion[]>([]);
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(false);
  const [cargandoRoles, setCargandoRoles] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const tenant = tenants.find((item) => `${item.tipo}:${item.id}` === tenantKey);
  const cambios = roles.some((rol) => rol.habilitado !== seleccionados.has(clave(rol)));

  // Al abrir: reinicia la selección durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => {
    if (open) { setTenantKey(''); setTenants([]); setRoles([]); setError(''); setCargando(true); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    let activo = true;
    perfilesUsuariosService.tenantsEliminacion()
      .then((data) => { if (activo) setTenants(data); })
      .catch((err) => { if (activo) setError(err.message || 'No se pudieron consultar los tenants.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [open]);

  // Al elegir tenant: reinicia roles y selección durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, tenant], () => {
    if (open && tenant) { setRoles([]); setSeleccionados(new Set()); setError(''); setCargandoRoles(true); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open || !tenant) return;
    let activo = true;
    perfilesUsuariosService.rolesEliminacion(tenant)
      .then((data) => {
        if (!activo) return;
        setRoles(data); setSeleccionados(new Set(data.filter((rol) => rol.habilitado).map(clave)));
      })
      .catch((err) => { if (activo) setError(err.message || 'No se pudieron consultar los roles.'); })
      .finally(() => { if (activo) setCargandoRoles(false); });
    return () => { activo = false; };
  }, [open, tenant]);

  const guardar = async () => {
    if (!tenant || guardando || cargandoRoles || !cambios) return;
    setGuardando(true);
    try {
      const lista = await perfilesUsuariosService.guardarEliminacion(tenant, roles.filter((rol) => seleccionados.has(clave(rol))).map(({ id, fuente }) => ({ id, fuente })));
      setRoles(lista); setSeleccionados(new Set(lista.filter((rol) => rol.habilitado).map(clave)));
      toast.success('Permisos de eliminación actualizados.');
      onChanged();
    } catch (err) { toast.error((err as Error).message || 'No se pudieron guardar los permisos.'); }
    finally { setGuardando(false); }
  };

  /** Marca o desmarca el permiso de eliminación de un rol. */
  const marcarRol = (rol: RolEliminacion, marcado: boolean) => {
    setSeleccionados((actual) => {
      const next = new Set(actual); if (marcado) next.add(clave(rol)); else next.delete(clave(rol)); return next;
    });
  };
  const totalSeleccionados = roles.filter((rol) => seleccionados.has(clave(rol))).length;

  return {
    tenants,
    tenantKey,
    setTenantKey,
    roles,
    seleccionados,
    cargando,
    cargandoRoles,
    guardando,
    error,
    tenant,
    cambios,
    guardar,
    marcarRol,
    totalSeleccionados,
  };
}
