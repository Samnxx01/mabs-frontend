import { esHerenciaBaseSa } from './herenciaBaseSa';
import { getUsuariosParametrizablesSa } from './support/diosReglaAlcanceHelpers';
import type { OpcionUsuarioArbol } from './usuariosPrincipalesAlcance';
import { idsPermisoRefsCoinciden, type SaJerarquiaMeta } from './support/parametrosGobernanzaPureHelpers';
import type { HerenciasAsociadasPorId } from './support/gobernanzaTiposCompartidos';

/** `usuarioId` solo en los grupos de un usuario: permite darle la herencia de su rol si aún no tiene una propia. */
type Grupo = { nombre: string; ids: string[]; usuarioId?: string };

/**
 * Agrupa las herencias por usuario. Con `arbol` (usuarios del tenant según usuarioprincipalrelaciones) los usuarios salen
 * en orden de árbol, con su sangría, y se suman los no principales que el selector del tenant no traía.
 */
export function gruposHerenciaSa(opciones: { id: string }[], datos: HerenciasAsociadasPorId, meta?: SaJerarquiaMeta, arbol: OpcionUsuarioArbol[] = []) {
  const baseUsuarios = getUsuariosParametrizablesSa(meta).filter(u => u.esPrincipal ? Boolean(meta?.usuarioId) : true);
  const usuarios = arbol.length ? [
    ...arbol
      .filter(o => o.seleccionable || baseUsuarios.some(u => u.id === o.id))
      .map(o => ({ id: o.id, label: o.etiqueta, esPrincipal: baseUsuarios.find(u => u.id === o.id)?.esPrincipal ?? o.esPrincipal })),
    ...baseUsuarios.filter(u => !arbol.some(o => o.id === u.id)),
  ] : baseUsuarios;
  const grupos: Grupo[] = usuarios.map(u => ({
    nombre: u.label + (u.esPrincipal && !/· principal$/i.test(u.label) ? ' · Principal' : ''), ids: [], usuarioId: u.id,
  }));
  const base: Grupo = { nombre: 'Herencia base del tenant', ids: [] };
  const otros: Grupo[] = [];
  for (const { id } of opciones) {
    const fila = datos[id];
    if (esHerenciaBaseSa(fila)) {
      base.ids.push(id);
      continue;
    }
    if (fila?.fuenteHerencia !== 'tenantSuperAdmin') {
      otros.push({ nombre: fila?.fuenteHerencia === 'regla' ? 'Vista previa de regla' : 'Otra herencia del ámbito', ids: [id] });
      continue;
    }
    const indice = usuarios.findIndex(u => idsPermisoRefsCoinciden(fila.usuarioId, u.id));
    if (indice >= 0) {
      grupos[indice].ids.push(id);
      continue;
    }
    const usuario = fila.usuarioId;
    const correo = usuario && typeof usuario === 'object' && 'correo' in usuario ? usuario.correo : null;
    otros.push({ nombre: typeof correo === 'string' && correo ? correo : 'Usuario sin identificar · ' + id.slice(-6), ids: [id] });
  }
  return [...(base.ids.length ? [base] : []), ...grupos, ...otros];
}