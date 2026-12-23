import { type UsuarioJerarquiaNivelRow } from '@/app/presentation/utils/jerarquiaUsuariosFlatten';

/** Tipos, constantes y utilidades de UsuariosTenantJerarquiaListadoModal, separados del componente y de su hook. */
export interface UsuariosTenantJerarquiaListadoModalProps {
  open: boolean;
  onClose: () => void;
  onEditUsuario?: (u: UsuarioJerarquiaNivelRow) => void;
}


export type EstadoListado = 'todos' | 'activos' | 'inactivos';

export const usuarioActivo = (estado: boolean | string) =>
  estado === true || (typeof estado === 'string' && ['activo', 'true'].includes(estado.trim().toLowerCase()));

export function filtrarUsuarios(
  rows: UsuarioJerarquiaNivelRow[],
  busqueda: string,
  estado: EstadoListado = 'todos',
): UsuarioJerarquiaNivelRow[] {
  const q = busqueda.trim().toLowerCase();
  const visibles = estado === 'todos' ? rows : rows.filter(u => usuarioActivo(u.estado) === (estado === 'activos'));
  if (!q) return visibles;
  return visibles.filter(
    (u) =>
      u.nombre.toLowerCase().includes(q) ||
      u.correo.toLowerCase().includes(q) ||
      (u.rolGlobal?.nombre ?? u.rol ?? '').toLowerCase().includes(q) ||
      u.contexto.toLowerCase().includes(q) ||
      (u.corporativoAsociado?.label ?? '').toLowerCase().includes(q),
  );
}
