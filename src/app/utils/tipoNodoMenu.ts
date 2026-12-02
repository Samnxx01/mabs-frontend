/**
 * Resuelve el tipo de un nodo de ruta (SUITE, MODULO, FORMULARIO, SUBFORMULARIO) a partir de su catálogo `tiponodorutas`.
 *
 * En el catálogo `codigo` identifica al catálogo (en estos datos vale «MABS» para todos los tipos) y el tipo real viaja en `nombre`
 * y en `order` (1 SUITE, 2 MODULO, 3 FORMULARIO, 4 SUBFORMULARIO). El texto `tipoNodo` guardado en la ruta también puede ser «MABS».
 */

/** Tipos del catálogo, en el orden de su campo `order` (1 a 4). */
export const TIPOS_NODO_CATALOGO = ['SUITE', 'MODULO', 'FORMULARIO', 'SUBFORMULARIO'] as const;

/** Datos mínimos del tipo de nodo poblado en la ruta. */
export type TipoNodoCatalogo = { codigo?: string | null; nombre?: string | null; order?: number | null } | string | null | undefined;

const normalizar = (valor: unknown): string =>
  String(valor ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();

/**
 * Devuelve el tipo de nodo en mayúsculas. Prioridad: `nombre` del catálogo, `codigo` del catálogo, texto `tipoNodo` de la ruta
 * (solo si es un tipo conocido) y, por último, `order`. Si nada coincide devuelve `codigo` o el texto tal cual (puede ser «MABS»).
 */
export function resolverTipoNodoMenu(tipoNodoId: TipoNodoCatalogo, tipoNodoTexto?: string | null): string {
  const catalogo = tipoNodoId && typeof tipoNodoId === 'object' ? tipoNodoId : null;
  const conocidos = TIPOS_NODO_CATALOGO as readonly string[];
  for (const candidato of [normalizar(catalogo?.nombre), normalizar(catalogo?.codigo), normalizar(tipoNodoTexto)]) {
    if (conocidos.includes(candidato)) return candidato;
  }
  const porOrden = Number(catalogo?.order);
  if (Number.isInteger(porOrden) && porOrden >= 1 && porOrden <= TIPOS_NODO_CATALOGO.length) return TIPOS_NODO_CATALOGO[porOrden - 1];
  return normalizar(catalogo?.codigo) || normalizar(tipoNodoTexto);
}
