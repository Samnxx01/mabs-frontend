import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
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

  /** Consulta el listado con promesas; `loading` lo enciende `cargar` o, al abrir, el ajuste de abajo. */
  const consultar = useCallback(() => listarUsuariosRolCorporativo()
    .then(setData)
    .catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : 'Error al cargar usuarios';
      toast.error(msg);
      setData(null);
    })
    .finally(() => setLoading(false)), []);

  const cargar = useCallback(async () => {
    setLoading(true);
    await consultar();
  }, [consultar]);

  // Al abrir se enciende la carga; al cerrar se limpia la búsqueda (durante el render, no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (open) setLoading(true);
    else setBusqueda('');
  }, { incluirMontaje: true });

  useEffect(() => {
    if (open) void consultar();
  }, [open, consultar]);

  const filtrados = useMemo(
    () => filtrarUsuariosPorCorreoRolUOrigen(data?.usuarios ?? [], busqueda),
    [data?.usuarios, busqueda],
  );

  return { loading, data, busqueda, setBusqueda, cargar, filtrados };
}
