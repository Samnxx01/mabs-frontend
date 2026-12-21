/**
 * Reglas y herencias guardadas de un tenant, listas para leer: nombres en lugar de ids.
 * Funciones puras: sin React, HTTP ni estado.
 */
import { SIN_NOMBRE, fechaLegible, filasDeDocumento, type FilaResultado } from '@/app/services/gobernanza/resultadoOperacionVista';
import { esHerenciaBaseSa } from '@/app/services/gobernanza/herenciaBaseSa';
import type { OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';
import type { SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { RecursoVista } from '@/app/services/reglasGobernanzaDiosService';

type Documento = Record<string, unknown>;

export type PermisosTenant = { clave: string; titulo: string; filas: FilaResultado[]; vistas: RecursoVista[] };

const objetos = (valor: unknown): Documento[] => (
  Array.isArray(valor) ? valor.filter((item): item is Documento => item !== null && typeof item === 'object') : []
);
const objeto = (valor: unknown): Documento => objetos([valor])[0] ?? {};
const texto = (valor: unknown): string => (typeof valor === 'string' ? valor.trim() : '');
const metodos = (acciones: unknown): string[] => objetos(acciones).map((accion) => texto(accion.method));
const conValores = (filas: FilaResultado[]): FilaResultado[] => filas
  .map((fila) => ({ ...fila, valores: fila.valores.filter(Boolean) }))
  .filter((fila) => fila.valores.length > 0);
const claveDe = (documento: Documento, indice: number): string => texto(documento.iud) || texto(documento._id) || String(indice);
const numerado = (titulo: string, indice: number, total: number): string => (total > 1 ? `${titulo} ${indice + 1} de ${total}` : titulo);

/** @param selects Catálogos de la pantalla; de ellos salen los nombres de los dominios. */
export function construirReglasTenant(reglas: Documento[], selects: Record<string, OpcionAltaTenant[]>): PermisosTenant[] {
  return reglas.map((regla, indice) => {
    const dominios = filasDeDocumento({ apisDominios: Array.isArray(regla.apisDominios) ? regla.apisDominios : [] }, selects)[0]?.valores ?? [];
    return {
      clave: claveDe(regla, indice),
      titulo: numerado('Regla', indice, reglas.length),
      filas: conValores([
        { etiqueta: 'Regla de plataforma', valores: [regla.securityPlatform === true ? 'Sí' : 'No'] },
        // Las reglas anteriores a la selección múltiple solo guardan el dominio como texto.
        { etiqueta: 'Dominios', valores: dominios.length
          ? dominios.map((nombre) => (nombre === SIN_NOMBRE ? 'No figura entre los dominios activos' : nombre))
          : [texto(regla.dominioTenatGlobales)] },
        { etiqueta: 'Acciones permitidas', valores: metodos(regla.accionesUsu) },
        { etiqueta: 'Políticas', valores: objetos(regla.politicasRuntimeIds).map((politica) => texto(politica.codigo)) },
        { etiqueta: 'Contexto', valores: objetos(regla.contextoDefi).map((contexto) => texto(contexto.contexto)) },
        { etiqueta: 'Última actualización', valores: [fechaLegible(regla.updatedAt)] },
      ]),
      vistas: objetos(regla.recurso) as RecursoVista[],
    };
  });
}

/**
 * Separa a quién se aplica la herencia de quién la registró (ver `esHerenciaBaseSa`).
 * @param meta Datos del tenant consultado.
 */
export function construirHerenciasTenant(herencias: Documento[], meta?: SaJerarquiaMeta): PermisosTenant[] {
  const tenant = [texto(meta?.codigoJerarquia), texto(meta?.rolNombre)].filter(Boolean).join(' · ') || 'Este tenant';
  return herencias.map((herencia, indice) => {
    const usuario = objeto(herencia.usuarioId);
    const perfil = objeto(usuario.perfilSuperAdmin);
    const nombre = [texto(perfil.nombre) || texto(usuario.nombre), texto(perfil.apellido) || texto(usuario.apellido)].filter(Boolean).join(' ');
    const persona = [nombre, texto(usuario.correo)].filter(Boolean).join(' · ');
    const rol = texto(objeto(herencia.rolId).rol);
    return {
      clave: claveDe(herencia, indice),
      titulo: numerado('Herencia', indice, herencias.length),
      filas: conValores([
        ...(esHerenciaBaseSa(herencia)
          ? [{ etiqueta: 'Aplica a', valores: [tenant] }, { etiqueta: 'Registrada por', valores: [[persona, rol && `rol ${rol}`].filter(Boolean).join(' · ')] }]
          : [{ etiqueta: 'Aplica a', valores: [persona || tenant] }, { etiqueta: 'Rol', valores: [rol] }]),
        { etiqueta: 'Acciones permitidas', valores: metodos(herencia.acciones) },
        { etiqueta: 'Última actualización', valores: [fechaLegible(herencia.updatedAt)] },
      ]),
      vistas: objetos(herencia.vistas) as RecursoVista[],
    };
  });
}
