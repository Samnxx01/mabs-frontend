/**
 * Filtros puros del árbol suite → módulo → formulario de recursos de una regla DIOS.
 */
import type { DiosRecursoRow, DiosRecursoSuiteJerarquia } from '@/app/services/gobernanza/support/diosReglaRecursosJerarquia';

/** Indica si algún valor contiene el término (sin término todo coincide). */
const coincide = (term: string, ...values: unknown[]): boolean =>
  !term || values.some((value) => String(value || '').toLocaleLowerCase('es').includes(term));

/**
 * Filtra el árbol: si la suite o el módulo coinciden se muestran completos; si no, solo los formularios que
 * coincidan.
 * @param idDe Obtiene el id de cada nodo.
 */
export const filtrarArbolRecursos = (
  tree: DiosRecursoSuiteJerarquia[],
  term: string,
  idDe: (nodo: unknown) => string,
): DiosRecursoSuiteJerarquia[] => {
  if (!term) return tree;
  return tree
    .map((suite) => {
      if (coincide(term, suite.name, idDe(suite))) return suite;
      const modulos = suite.modulos
        .map((mod) => {
          if (coincide(term, mod.name, idDe(mod))) return mod;
          const formularios = mod.formularios.filter((formulario) =>
            coincide(term, formulario.name, formulario.path, formulario.tipo, idDe(formulario))
          );
          return { ...mod, formularios };
        })
        .filter((mod) => mod.formularios.length > 0);
      return { ...suite, modulos };
    })
    .filter((suite) => suite.modulos.length > 0);
};

/** Lista plana sin repetidos que coincide con la búsqueda. */
export const filtrarRecursosPlanos = (
  flat: DiosRecursoRow[],
  term: string,
  idDe: (nodo: unknown) => string,
): DiosRecursoRow[] =>
  flat.filter((recurso, idx, arr) =>
    arr.findIndex((o) => idDe(o) === idDe(recurso)) === idx
    && coincide(term, recurso.name, recurso.path, idDe(recurso))
  );

/** Añade o quita varios ids de la selección. */
export const aplicarMarcaRecursos = (seleccion: Set<string>, ids: string[], on: boolean): string[] => {
  const next = new Set(seleccion);
  ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
  return Array.from(next);
};
