/**
 * Cálculos puros de la lista de dominios y URLs parametrizadas.
 */
import { PREFIJO_PARAMETRO, esParametro, type Dominio, type VistaDominios } from '../types/parametrizacion.types';

/** Quita el prefijo de parámetro para obtener el nombre que conoce el backend. */
export const nombreDeParametro = (etiqueta: string) => etiqueta.slice(PREFIJO_PARAMETRO.length);

const etiquetaDe = (fila: Dominio) => String(fila.etiquetas ?? '').trim().toUpperCase();

/** Indica si alguno de los valores contiene el texto buscado (sin texto, todo coincide). */
const coincide = (texto: string, ...valores: unknown[]) =>
  !texto || valores.some((v) => String(v ?? '').toLowerCase().includes(texto));

/**
 * Prepara lo que se lista en la pestaña activa.
 * @returns `filas` filtradas, `sinFila` (parámetros del catálogo aún sin registro, ya filtrados) y
 * `vacio` cuando no queda nada que mostrar.
 */
export const construirListadoDominios = (
  dominios: Dominio[],
  parametrosCatalogo: string[],
  vista: VistaDominios,
  busqueda: string,
) => {
  const texto = busqueda.trim().toLowerCase();
  const parametros = dominios.filter(esParametro);
  // El catálogo lo entrega el backend a quien tiene alcance; sin él solo se ven las filas existentes.
  const catalogo = parametrosCatalogo.map((nombre) => `${PREFIJO_PARAMETRO}${nombre}`);
  const sinFila = catalogo.filter((etiqueta) => !parametros.some((fila) => etiquetaDe(fila) === etiqueta));
  const filas = dominios.filter((fila) =>
    esParametro(fila) === (vista === 'parametros') && coincide(texto, fila.etiquetas, fila.dominio, fila.proovedor));

  return {
    filas,
    sinFila: vista === 'parametros' ? sinFila.filter((etiqueta) => coincide(texto, etiqueta)) : [],
    vacio: !filas.length && (vista === 'dominios' || !sinFila.length),
  };
};
