import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { getJerarquiaUsuarios, type JerarquiaUsuarioNivelApiRow } from '@/app/services/tenantUsuariosService';
import {
  opcionesUsuarioNoPrincipal,
  usuariosNoPrincipalesDelTenant,
} from '@/app/services/gobernanza/usuariosPrincipalesAlcance';

type UsuarioFila = JerarquiaUsuarioNivelApiRow & { usuarioPrincipalRol?: boolean };

/**
 * Carga los usuarios no principales del tenant elegido y controla la selección.
 * @param tenantSuperAdminId Tenant cuyos usuarios se listan.
 * @param onChange Se invoca al elegir (o limpiar) un usuario.
 */
export function useUsuariosNoPrincipales(tenantSuperAdminId: string, onChange?: (usuarioId: string) => void) {
  const [usuarios, setUsuarios] = useState<UsuarioFila[]>([]);
  const [cargando, setCargando] = useState(false);
  const [seleccionado, setSeleccionado] = useState('');
  // El usuario de la propia sesión (JWT) no se lista, igual que los principales.
  const { user } = useAuth();
  const correoSesion = String((user as { correo?: unknown } | null)?.correo || '').trim().toLowerCase();

  useEffect(() => {
    let activo = true;
    setSeleccionado('');
    onChange?.('');
    if (!tenantSuperAdminId) { setUsuarios([]); return undefined; }
    setCargando(true);
    // forceRefresh: la lista general se cachea unos segundos y no debe mostrar como "no principal" a quien se acaba de marcar.
    getJerarquiaUsuarios({ forceRefresh: true })
      .then((res) => {
        if (!activo) return;
        const filas = (res?.usuariosPorNivel?.sa ?? []) as UsuarioFila[];
        setUsuarios(usuariosNoPrincipalesDelTenant(filas, correoSesion, tenantSuperAdminId));
      })
      .catch(() => { if (activo) setUsuarios([]); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSuperAdminId]);

  const opciones = useMemo(() => opcionesUsuarioNoPrincipal(usuarios), [usuarios]);

  /** Registra la elección y la notifica. */
  const seleccionar = (usuarioId: string): void => {
    setSeleccionado(usuarioId);
    onChange?.(usuarioId);
  };

  return { cargando, seleccionado, seleccionar, opciones };
}
