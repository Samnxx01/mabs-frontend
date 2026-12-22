import { esHerenciaBaseSa } from './herenciaBaseSa';
import { getUsuariosParametrizablesSa } from './support/diosReglaAlcanceHelpers';
import { idsPermisoRefsCoinciden, type SaJerarquiaMeta } from './support/parametrosGobernanzaPureHelpers';
import type { HerenciasAsociadasPorId } from './support/gobernanzaTiposCompartidos';

/** `usuarioId` solo en los grupos de un usuario: permite darle la herencia de su rol si aún no tiene una propia. */
type Grupo = { nombre: string; ids: string[]; usuarioId?: string };

export function gruposHerenciaSa(opciones: { id: string }[], datos: HerenciasAsociadasPorId, meta?: SaJerarquiaMeta) {
  const usuarios = getUsuariosParametrizablesSa(meta).filter(u => u.esPrincipal ? Boolean(meta?.usuarioId) : true);
  const grupos: Grupo[] = usuarios.map(u => ({
    nombre: u.label + (u.esPrincipal ? ' · Principal' : ''), ids: [], usuarioId: u.id,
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