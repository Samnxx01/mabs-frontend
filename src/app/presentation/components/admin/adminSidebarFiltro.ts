/**
 * Filtro del menú lateral de administración.
 *
 * Con texto, el menú deja de mostrar el árbol completo y lista SOLO los nodos de tipo FORMULARIO y SUBFORMULARIO
 * cuyo nombre (`label`) o `path` coincidan con lo escrito. Sin texto, el menú muestra el árbol de siempre.
 */

/** Forma mínima de un nodo del menú que necesita el filtro. */
export interface NodoMenuFiltrable {
  id: string;
  label: string;
  path: string;
  tipoNodo?: string | null;
  /** Código del catálogo de tipos de nodo. Tiene prioridad sobre `tipoNodo`, que puede traer un texto heredado ("MABS"). */
  tipoNodoCodigo?: string | null;
  children: NodoMenuFiltrable[];
}

/** Tipos de nodo que el filtro puede listar. */
const TIPOS_FILTRABLES = new Set(['FORMULARIO', 'SUBFORMULARIO']);

/** Minúsculas y sin tildes, para que «configuración» coincida con «configuracion». */
export const normalizarTextoFiltro = (valor: unknown): string =>
  String(valor ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Recorre el árbol y devuelve, en orden, los nodos FORMULARIO/SUBFORMULARIO que coinciden. Cada palabra escrita debe
 * aparecer en el nombre o en el path (AND). Devuelve `[]` si no hay texto. Los nodos se devuelven sin hijos y sin repetir.
 */
export function filtrarNodosFormulario<T extends NodoMenuFiltrable>(arbol: T[], texto: string): T[] {
  const terminos = normalizarTextoFiltro(texto).split(/\s+/).filter(Boolean);
  if (!terminos.length) return [];
  const resultado: T[] = [];
  const vistos = new Set<string>();
  const visitar = (nodos: T[]): void => {
    for (const nodo of nodos) {
      const tipo = String(nodo.tipoNodoCodigo || nodo.tipoNodo || '').trim().toUpperCase();
      if (TIPOS_FILTRABLES.has(tipo) && !vistos.has(nodo.id)) {
        const pajar = `${normalizarTextoFiltro(nodo.label)} ${normalizarTextoFiltro(nodo.path)}`;
        if (terminos.every((termino) => pajar.includes(termino))) {
          vistos.add(nodo.id);
          resultado.push({ ...nodo, children: [] });
        }
      }
      if (nodo.children?.length) visitar(nodo.children as T[]);
    }
  };
  visitar(arbol);
  return resultado;
}
