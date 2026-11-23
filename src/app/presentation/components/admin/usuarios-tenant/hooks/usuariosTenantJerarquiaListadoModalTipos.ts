import { type UsuarioJerarquiaNivelRow } from '@/app/presentation/utils/jerarquiaUsuariosFlatten';

/** Tipos, constantes y utilidades de UsuariosTenantJerarquiaListadoModal, separados del componente y de su hook. */
export interface UsuariosTenantJerarquiaListadoModalProps {
  open: boolean;
  onClose: () => void;
  onEditUsuario?: (u: UsuarioJerarquiaNivelRow) => void;
}


export function filtrarUsuarios(
  rows: UsuarioJerarquiaNivelRow[],
  busqueda: string,
): UsuarioJerarquiaNivelRow[] {
  const q = busqueda.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (u) =>
      u.nombre.toLowerCase().includes(q) ||
      u.correo.toLowerCase().includes(q) ||
      (u.rolGlobal?.nombre ?? u.rol ?? '').toLowerCase().includes(q) ||
      u.contexto.toLowerCase().includes(q) ||
      (u.corporativoAsociado?.label ?? '').toLowerCase().includes(q),
  );
}
