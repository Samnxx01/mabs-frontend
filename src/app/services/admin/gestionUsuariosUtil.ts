/**
 * Reglas puras de la pantalla de gestión de usuarios.
 */
import type { User } from '@/types/common';
import type { User as UsuarioFormulario } from '@/types/components';

/** El estado puede llegar como booleano o como texto. */
export const esUsuarioActivo = (estado: User['estado']): boolean =>
  estado === true || estado === 'ACTIVO' || estado === 'true';

/** Usuario en la forma que espera el modal de edición (estado como texto y nombres sin nulos). */
export const usuarioParaEdicion = (usuario: User): UsuarioFormulario => ({
  ...usuario,
  nombre: usuario.nombre ?? '',
  apellido: usuario.apellido ?? '',
  estado: typeof usuario.estado === 'boolean'
    ? (usuario.estado ? 'ACTIVO' : 'INACTIVO')
    : usuario.estado,
});
