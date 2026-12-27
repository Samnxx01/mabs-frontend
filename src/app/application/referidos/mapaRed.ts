/** Geometría del mapa de la red de referidos. Funciones puras, sin React ni DOM. */
import type { NodoReferido } from '@/app/services/referidos/redReferidosTipos';

const ANCHO_COLUMNA = 130;
const ALTO_NIVEL = 130;
const MARGEN_SUPERIOR = 40;
const MARGEN_INFERIOR = 70;

export interface PuntoMapa {
  id: string;
  x: number;
  y: number;
  iniciales: string;
  titulo: string;
  monto: number;
  esRaiz: boolean;
}
export interface EnlaceMapa { id: string; desde: { x: number; y: number }; hasta: { x: number; y: number } }
export interface MapaRed { nodos: PuntoMapa[]; enlaces: EnlaceMapa[]; ancho: number; alto: number }

export const nombrePersona = ({ usuario }: NodoReferido): string =>
  [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') || usuario.correo || 'Referido';

export function inicialesPersona({ usuario }: NodoReferido): string {
  const base = [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') || (usuario.correo || '').split('@')[0];
  const partes = base.split(/[\s._-]+/).filter(Boolean);
  return partes.slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || 'R';
}

export const aplanarRed = (arbol: NodoReferido[]): NodoReferido[] =>
  arbol.flatMap((nodo) => [nodo, ...aplanarRed(nodo.referidos)]);

const montoGenerado = (nodo: NodoReferido) =>
  nodo.vouchersHistoricos.reduce((suma, voucher) => suma + Number(voucher.montoGanado || 0), 0);

/** Árbol ordenado: cada hoja ocupa una columna y cada padre queda centrado sobre sus hijos. */
export function disponerMapaRed(arbol: NodoReferido[], montoPropio: number | null): MapaRed {
  const nodos: PuntoMapa[] = [];
  const enlaces: EnlaceMapa[] = [];
  let columna = 0;
  let profundidadMaxima = 0;

  const ubicar = (nodo: NodoReferido, profundidad: number): PuntoMapa => {
    profundidadMaxima = Math.max(profundidadMaxima, profundidad);
    const hijos = nodo.referidos.map((hijo) => ubicar(hijo, profundidad + 1));
    const x = hijos.length
      ? (hijos[0].x + hijos[hijos.length - 1].x) / 2
      : ANCHO_COLUMNA * (columna++ + 0.5);
    const punto: PuntoMapa = {
      id: nodo.usuario.id,
      x,
      y: MARGEN_SUPERIOR + ALTO_NIVEL * profundidad,
      iniciales: inicialesPersona(nodo),
      titulo: nombrePersona(nodo),
      monto: montoGenerado(nodo),
      esRaiz: false,
    };
    nodos.push(punto);
    hijos.forEach((hijo) => enlaces.push({ id: `${punto.id}-${hijo.id}`, desde: punto, hasta: hijo }));
    return punto;
  };

  // Con `montoPropio` se antepone el usuario autenticado; al filtrar por persona, ella es la raíz.
  const conRaiz = montoPropio !== null;
  const primeros = arbol.map((nodo) => ubicar(nodo, conRaiz ? 1 : 0));
  if (conRaiz && primeros.length) {
    const raiz: PuntoMapa = {
      id: 'yo',
      x: (primeros[0].x + primeros[primeros.length - 1].x) / 2,
      y: MARGEN_SUPERIOR,
      iniciales: 'Tú',
      titulo: 'Tu red',
      monto: montoPropio,
      esRaiz: true,
    };
    nodos.push(raiz);
    primeros.forEach((hijo) => enlaces.push({ id: `yo-${hijo.id}`, desde: raiz, hasta: hijo }));
  }

  return {
    nodos,
    enlaces,
    ancho: Math.max(1, columna) * ANCHO_COLUMNA,
    alto: MARGEN_SUPERIOR + ALTO_NIVEL * profundidadMaxima + MARGEN_INFERIOR,
  };
}
