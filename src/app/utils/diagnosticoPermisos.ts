import { getCurrentClientProfile } from '@/app/services/authService';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import { ofuscarIdsEn } from '@/app/utils/ofuscarIds';

type UsuarioSesion = Record<string, any> | null | undefined;

/** Roles que trae la sesión, por campo, para ver de dónde sale cada uno. */
export const rolesDeSesion = (usuario: UsuarioSesion): Record<string, string | null> => {
  const texto = (valor: unknown): string | null =>
    typeof valor === 'string' && valor.trim() ? valor.trim() : null;
  return {
    'rolInfo.nombre': texto(usuario?.rolInfo?.nombre),
    'auth.rol.nombre': texto(usuario?.auth?.rol?.nombre),
    'auth.tenantScope.rol.nombre': texto(usuario?.auth?.tenantScope?.rol?.nombre),
    rol: texto(usuario?.rol),
    role: texto(usuario?.role),
  };
};

/**
 * Imprime en la consola el estado del check "usuario principal (padre)" de la sesión actual: lo que trae la
 * sesión guardada y lo que dice el servidor ahora mismo, con la consecuencia (administra o solo consulta).
 * También queda disponible a mano como `window.mabsPermisos()`.
 */
export async function imprimirPermisosEnConsola(
  usuario: UsuarioSesion,
  extra: Record<string, unknown> = {},
): Promise<void> {
  console.group('[MABS][PRINCIPAL] Estado del usuario principal (padre)');
  console.log('Correo:', usuario?.correo ?? null);
  console.table(rolesDeSesion(usuario));

  type EstadoServidor = { usuarioPrincipalRol?: boolean; hayPrincipalEnMiRol?: boolean };
  let servidor = null as EstadoServidor | null;
  try {
    const respuesta = (await getCurrentClientProfile()) as { sesion?: EstadoServidor } | null;
    servidor = respuesta?.sesion ?? null;
  } catch (error) {
    console.warn('No se pudo consultar al servidor (¿backend caído?):', error);
  }

  const enSesion = usuario?.usuarioPrincipalRol;
  const esPrincipal = servidor?.usuarioPrincipalRol ?? enSesion ?? null;
  const hayPrincipal = servidor?.hayPrincipalEnMiRol ?? usuario?.hayPrincipalEnMiRol ?? null;
  console.log('Check "usuario principal" en la sesión guardada:', enSesion ?? 'sin dato');
  console.log('Check "usuario principal" según el servidor ahora:', servidor ? servidor.usuarioPrincipalRol : 'sin respuesta');
  console.log('¿Mi rol/tenant tiene algún principal marcado?:', hayPrincipal);
  console.log(
    'Consecuencia:',
    esPrincipal === true
      ? 'ERES el principal: administras (escritura permitida).'
      : hayPrincipal === true
        ? 'NO eres el principal y hay uno marcado: solo consulta (POST/PUT/PATCH/DELETE bloqueados en vistas admin).'
        : 'Sin principal marcado en tu rol/tenant: sin restricción.',
  );
  if (Object.keys(extra).length) console.log('Decisiones de esta pantalla:', ofuscarIdsEn(extra));

  // Estado de principal de todos los usuarios que ve esta sesión (colección regisusus: usuarioPrincipalRol y
  // principalPadreId). `padre` se resuelve contra la misma lista; "(fuera de tu alcance)" si no la ve.
  try {
    const jerarquia = await getJerarquiaUsuarios({ forceRefresh: true });
    const filas = [
      ...(jerarquia?.usuariosPorNivel?.sa ?? []),
      ...(jerarquia?.usuariosPorNivel?.tg ?? []),
      ...(jerarquia?.usuariosPorNivel?.tc ?? []),
    ] as Array<Record<string, any>>;
    const idDe = (u: Record<string, any>): string => String(u.iud ?? u._id ?? u.id ?? '');
    const correoPorId = new Map(filas.map((u) => [idDe(u), String(u.correo ?? u.email ?? '')]));
    console.log('Usuarios y su estado de principal (colección regisusus):');
    console.table(
      filas.map((u) => ({
        correo: u.correo ?? u.email ?? idDe(u),
        nivel: u.nivel,
        rol: u.rol,
        esPrincipal: u.usuarioPrincipalRol === true,
        padrePrincipal: u.principalPadreId
          ? (correoPorId.get(String(u.principalPadreId)) || '(fuera de tu alcance)')
          : (u.usuarioPrincipalRol === true ? '— (raíz, lo designó DIOS)' : ''),
      })),
    );
  } catch (error) {
    console.warn('No se pudo leer la lista de usuarios:', error);
  }
  console.groupEnd();
}
