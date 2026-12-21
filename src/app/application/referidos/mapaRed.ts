/**
 * @module
 * Disposición del mapa de referidos: a partir del árbol calcula dónde va cada persona y qué línea la une con quien la
 * invitó. Cálculo puro: sin React, DOM ni HTTP.
 */
import type { NodoReferido } from '@/app/services/referidos/redComisionesTipos';

export const ANCHO_NODO = 136;
export const ALTO_NODO = 124;
const PASO_X = ANCHO_NODO + 20;
const PASO_Y = ALTO_NODO + 36;
/** Personas que se dibujan por rama antes de agrupar el resto en «+N». */
export const PERSONAS_POR_RAMA = 8;
/** Clave de la rama que nace del usuario de la sesión. */
export const CLAVE_PROPIA = 'yo';

export type TipoNodoMapa = 'referidor' | 'propio' | 'persona' | 'mas' | 'invitar';
export interface NodoMapa {
  /** Ruta desde el usuario; no cambia al actualizar los datos y así se conservan las ramas abiertas. */
  clave: string;
  tipo: TipoNodoMapa;
  /** Centro horizontal y borde superior, en píxeles del lienzo. */
  x: number; y: number;
  persona?: NodoReferido;
  /** En «+N»: personas sin dibujar y rama a la que pertenecen. */
  ocultos?: number; rama?: string;
}
export interface EnlaceMapa { clave: string; trazo: string; historico: boolean }
export interface MapaRed { nodos: NodoMapa[]; enlaces: EnlaceMapa[]; ancho: number; alto: number }
type Rama = Omit<NodoMapa, 'x' | 'y'> & { hijos: Rama[] };

export interface OpcionesMapa {
  conReferidor: boolean; conInvitar: boolean;
  abiertas: ReadonlySet<string>;
  /** Límite de personas por rama cuando se pidió ver más. */
  limites: Readonly<Record<string, number>>;
}

const hijosDe = (rama: string, personas: NodoReferido[], opciones: OpcionesMapa): Rama[] => {
  const limite = opciones.limites[rama] ?? PERSONAS_POR_RAMA;
  const ocultos = personas.length - limite;
  const ramas: Rama[] = personas.slice(0, limite).map(persona => {
    const clave = `${rama}/${persona.usuario.id}`;
    return { clave, tipo: 'persona', persona, hijos: opciones.abiertas.has(clave) ? hijosDe(clave, persona.referidos, opciones) : [] };
  });
  if (ocultos > 0) ramas.push({ clave: `${rama}/+`, tipo: 'mas', ocultos, rama, hijos: [] });
  return ramas;
};

/** Ubica cada rama centrada sobre sus hijos; ninguna persona se superpone con otra. */
export function disponerMapaRed(arbol: NodoReferido[], opciones: OpcionesMapa): MapaRed {
  const propio: Rama = { clave: CLAVE_PROPIA, tipo: 'propio', hijos: hijosDe(CLAVE_PROPIA, arbol, opciones) };
  if (opciones.conInvitar) propio.hijos.push({ clave: 'invitar', tipo: 'invitar', hijos: [] });
  const raiz: Rama = opciones.conReferidor ? { clave: 'referidor', tipo: 'referidor', hijos: [propio] } : propio;

  const nodos: NodoMapa[] = [];
  const enlaces: EnlaceMapa[] = [];
  let columna = 0;
  let filas = 0;
  const ubicar = ({ hijos, ...datos }: Rama, fila: number): NodoMapa => {
    filas = Math.max(filas, fila);
    const ubicados = hijos.map(hijo => ubicar(hijo, fila + 1));
    const x = ubicados.length ? (ubicados[0].x + ubicados[ubicados.length - 1].x) / 2 : PASO_X * columna++ + PASO_X / 2;
    const nodo: NodoMapa = { ...datos, x, y: fila * PASO_Y };
    nodos.push(nodo);
    for (const hijo of ubicados) {
      const inicio = nodo.y + ALTO_NODO;
      const medio = (inicio + hijo.y) / 2;
      enlaces.push({ clave: hijo.clave, historico: hijo.persona?.origenHistorico === true,
        trazo: `M${x} ${inicio} C${x} ${medio} ${hijo.x} ${medio} ${hijo.x} ${hijo.y}` });
    }
    return nodo;
  };
  ubicar(raiz, 0);
  return { nodos: nodos.sort((a, b) => a.y - b.y || a.x - b.x), enlaces, ancho: columna * PASO_X, alto: filas * PASO_Y + ALTO_NODO };
}

/** Localiza a la persona de una clave aunque su rama esté cerrada; null si ya no está en la página cargada. */
export function buscarPersona(arbol: NodoReferido[], clave: string | null): NodoReferido | null {
  let personas = arbol;
  let encontrada: NodoReferido | null = null;
  for (const id of clave?.split('/').slice(1) ?? []) {
    encontrada = personas.find(persona => persona.usuario.id === id) ?? null;
    if (!encontrada) return null;
    personas = encontrada.referidos;
  }
  return encontrada;
}

/** Nombre visible; sin nombre se usa el correo antes que un texto genérico. */
export const nombrePersona = ({ usuario }: NodoReferido): string =>
  [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') || usuario.correo || 'Referido';

/** Una o dos iniciales para el avatar. */
export const iniciales = (texto: string): string =>
  (texto.split('@')[0].match(/[\p{L}\p{N}]+/gu) ?? ['?']).slice(0, 2).map(parte => parte[0]).join('').toUpperCase();

export const ESCALA_MIN = 0.4;
export const ESCALA_MAX = 1.6;
export interface Encuadre { escala: number; x: number; y: number }
export const limitarEscala = (escala: number): number => Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, escala));

/** Encuadre que muestra el mapa completo; si no cabe ni al mínimo, centra al usuario de la sesión. */
export function encuadrar(mapa: MapaRed, vista: { ancho: number; alto: number }, margen = 24): Encuadre {
  const escala = Math.min(1, limitarEscala(Math.min((vista.ancho - margen * 2) / mapa.ancho, (vista.alto - margen * 2) / mapa.alto)));
  const cabe = mapa.ancho * escala <= vista.ancho;
  const centro = cabe ? mapa.ancho / 2 : mapa.nodos.find(nodo => nodo.tipo === 'propio')?.x ?? mapa.ancho / 2;
  return { escala, x: vista.ancho / 2 - centro * escala, y: Math.max(margen, (vista.alto - mapa.alto * escala) / 2) };
}

/** Cambia el zoom sin mover el centro de la vista. */
export function acercar(actual: Encuadre, factor: number, vista: { ancho: number; alto: number }): Encuadre {
  const escala = limitarEscala(actual.escala * factor);
  const razon = escala / actual.escala;
  return { escala, x: vista.ancho / 2 - (vista.ancho / 2 - actual.x) * razon, y: vista.alto / 2 - (vista.alto / 2 - actual.y) * razon };
}
