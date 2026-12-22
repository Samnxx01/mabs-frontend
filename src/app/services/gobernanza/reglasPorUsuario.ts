import { getUsuariosParametrizablesSa } from './support/diosReglaAlcanceHelpers';
import { idsPermisoRefsCoinciden, type SaJerarquiaMeta } from './support/parametrosGobernanzaPureHelpers';
import type { PermisosTenant } from './permisosTenantVista';

type Grupo = { clave: string; nombre: string; reglas: PermisosTenant[] };

export function agruparReglasPorUsuario(
  documentos: Record<string, unknown>[], permisos: PermisosTenant[], meta?: SaJerarquiaMeta,
): Grupo[] {
  const usuarios = getUsuariosParametrizablesSa(meta);
  const grupos = new Map<string, Grupo>();
  function agregar(clave: string, nombre: string, regla: PermisosTenant) {
    const grupo = grupos.get(clave) ?? { clave, nombre, reglas: [] as PermisosTenant[] };
    if (grupo.reglas[grupo.reglas.length - 1] !== regla) grupo.reglas.push(regla);
    grupos.set(clave, grupo);
  }
  documentos.forEach(({ usuariosAlcanceIds: refs }, i) => {
    const regla = permisos[i];
    if (refs == null || (Array.isArray(refs) && !refs.length)) {
      agregar('general', 'Sin usuarios especificados', regla);
      return;
    }
    for (const ref of Array.isArray(refs) ? refs : [null]) {
      const usuario = usuarios.find((u) => idsPermisoRefsCoinciden(ref, u.id));
      if (!usuario) {
        agregar('desconocido', 'Usuarios sin identificar en este tenant', regla);
        continue;
      }
      const nombre = usuario.label === usuario.id ? 'Usuario sin nombre' : usuario.label;
      agregar('usuario-' + usuario.id, nombre + (usuario.esPrincipal ? ' · Principal' : ''), regla);
    }
  });
  return Array.from(grupos.values(), (grupo) => ({
    ...grupo,
    reglas: grupo.reglas.map((regla, i) => ({
      ...regla,
      titulo: grupo.reglas.length === 1 ? 'Regla' : 'Regla ' + (i + 1) + ' de ' + grupo.reglas.length,
    })),
  }));
}
