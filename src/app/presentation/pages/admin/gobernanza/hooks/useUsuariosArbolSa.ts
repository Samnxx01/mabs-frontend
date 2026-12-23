import { useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { esUsuarioDios } from '@/app/utils/esDios';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import {
  opcionesUsuariosEnArbol,
  type FilaUsuarioNoPrincipal,
  type OpcionUsuarioArbol,
} from '@/app/services/gobernanza/usuariosPrincipalesAlcance';

/**
 * Usuarios de un tenant SuperAdmin como árbol (principal → hijos y miembros), según usuarioprincipalrelaciones.
 * Sirve a las pantallas de reglas y herencias para mostrar de quién depende cada usuario.
 * @param tenantSuperAdminId Tenant cuyos usuarios se listan; vacío = sin lista.
 * @returns Opciones en orden de árbol (vacío mientras carga, sin tenant o si la carga falla).
 */
export function useUsuariosArbolSa(tenantSuperAdminId: string): OpcionUsuarioArbol[] {
  const [opciones, setOpciones] = useState<OpcionUsuarioArbol[]>([]);
  const { user } = useAuth();
  const correoSesion = String((user as { correo?: unknown } | null)?.correo || '').trim().toLowerCase();

  useEffect(() => {
    let activo = true;
    if (!tenantSuperAdminId) return undefined;
    getJerarquiaUsuarios()
      .then((res) => {
        if (!activo) return;
        setOpciones(opcionesUsuariosEnArbol((res?.usuariosPorNivel?.sa ?? []) as FilaUsuarioNoPrincipal[], correoSesion, tenantSuperAdminId, esUsuarioDios(user)));
      })
      .catch(() => { if (activo) setOpciones([]); });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo reacciona al tenant; el correo de sesión no cambia con la pantalla abierta
  }, [tenantSuperAdminId]);

  // Sin tenant no se muestra lo cargado antes (sin tocar el estado dentro del efecto).
  return tenantSuperAdminId ? opciones : [];
}
