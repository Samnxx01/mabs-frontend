import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { useAuth } from '@/app/providers/AuthProvider';
import { esUsuarioDios } from '@/app/utils/esDios';
import { getJerarquiaUsuarios, type JerarquiaUsuarioNivelApiRow } from '@/app/services/tenantUsuariosService';
import { opcionesUsuariosEnArbol, type OpcionUsuarioArbol } from '@/app/services/gobernanza/usuariosPrincipalesAlcance';

type UsuarioFila = JerarquiaUsuarioNivelApiRow & { usuarioPrincipalRol?: boolean };

/**
 * Carga los usuarios del tenant elegido como árbol (principal → hijos y miembros) y controla la selección.
 * Solo se pueden elegir los no principales; los principales se muestran para dar contexto.
 * @param tenantSuperAdminId Tenant cuyos usuarios se listan.
 * @param onChange Se invoca al elegir (o limpiar) un usuario.
 */
export function useUsuariosNoPrincipales(tenantSuperAdminId: string, onChange?: (usuarioId: string) => void) {
  const [opciones, setOpciones] = useState<OpcionUsuarioArbol[]>([]);
  // Nace en true si ya hay tenant: el efecto de abajo carga la lista al montar.
  const [cargando, setCargando] = useState(Boolean(tenantSuperAdminId));
  const [seleccionado, setSeleccionado] = useState('');
  // El usuario de la propia sesión (JWT) no se lista, igual que los principales.
  const { user } = useAuth();
  const correoSesion = String((user as { correo?: unknown } | null)?.correo || '').trim().toLowerCase();

  // Al cambiar el tenant se limpian la selección y la lista durante el render. Sin tenant la lista se vacía y
  // `cargando` no se toca (igual que antes: queda como estuviera); con tenant se enciende el indicador.
  useAjustarAlCambiar([tenantSuperAdminId], () => {
    setSeleccionado('');
    if (!tenantSuperAdminId) setOpciones([]);
    else setCargando(true);
  });

  useEffect(() => {
    let activo = true;
    onChange?.('');
    if (!tenantSuperAdminId) return undefined;
    // forceRefresh: la lista general se cachea unos segundos y no debe mostrar como "no principal" a quien se acaba de marcar.
    getJerarquiaUsuarios({ forceRefresh: true })
      .then((res) => {
        if (!activo) return;
        const filas = (res?.usuariosPorNivel?.sa ?? []) as UsuarioFila[];
        setOpciones(opcionesUsuariosEnArbol(filas, correoSesion, tenantSuperAdminId, esUsuarioDios(user)));
      })
      .catch(() => { if (activo) setOpciones([]); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange (callback del padre) y correoSesion no deben relanzar la carga ni limpiar la selección: el efecto solo reacciona al cambio de tenant
  }, [tenantSuperAdminId]);

  /** Registra la elección y la notifica. */
  const seleccionar = (usuarioId: string): void => {
    setSeleccionado(usuarioId);
    onChange?.(usuarioId);
  };

  return { cargando, seleccionado, seleccionar, opciones };
}
