import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { listarUsuariosRolCorporativo, type ListadoUsuariosRolCorporativoResponse } from '@/app/services/tenantUsuariosService';
import { filtrarUsuariosPorCorreoRolUOrigen } from '@/app/services/usuariosRolCorporativoVista';

/**
 * Carga y búsqueda del listado resumido de usuarios con rol corporativo.
 * @param open Indica si el diálogo está abierto.
 */
export function useUsuariosRolCorporativoModal(open: boolean) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ListadoUsuariosRolCorporativoResponse | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      setData(await listarUsuariosRolCorporativo());
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar usuarios';
      toast.error(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void cargar();
    } else {
      setBusqueda('');
    }
  }, [open, cargar]);

  const filtrados = useMemo(
    () => filtrarUsuariosPorCorreoRolUOrigen(data?.usuarios ?? [], busqueda),
    [data?.usuarios, busqueda],
  );

  return { loading, data, busqueda, setBusqueda, cargar, filtrados };
}
