/** Estado visual de la red: vista mapa/lista, persona filtrada y zoom. No hace peticiones. */
import { useMemo, useRef, useState } from 'react';
import { aplanarRed, disponerMapaRed, nombrePersona } from '@/app/application/referidos/mapaRed';
import type { NodoReferido } from '@/app/services/referidos/redReferidosTipos';

export const TODOS = 'todos';
const PASO_ZOOM = 0.2;
const ZOOM_MINIMO = 0.3;
const ZOOM_MAXIMO = 2;

export function useVistaRed(arbol: NodoReferido[], totalPropio: number) {
  const [vista, setVista] = useState<'mapa' | 'lista'>('mapa');
  const [persona, setPersona] = useState(TODOS);
  /** `null` = ajustado al ancho disponible. */
  const [escala, setEscala] = useState<number | null>(null);
  const lienzo = useRef<SVGSVGElement>(null);

  const personas = useMemo(() => aplanarRed(arbol), [arbol]);
  const elegida = personas.find((nodo) => nodo.usuario.id === persona);
  const visibles = useMemo(() => (elegida ? [elegida] : arbol), [elegida, arbol]);
  const mapa = useMemo(() => disponerMapaRed(visibles, elegida ? null : totalPropio), [visibles, elegida, totalPropio]);
  const opciones = useMemo(
    () => personas.map((nodo) => ({ id: nodo.usuario.id, nombre: nombrePersona(nodo) })),
    [personas],
  );

  const acercar = (sentido: 1 | -1) => {
    const actual = escala ?? (lienzo.current?.clientWidth ?? mapa.ancho) / mapa.ancho;
    setEscala(Math.min(ZOOM_MAXIMO, Math.max(ZOOM_MINIMO, actual + sentido * PASO_ZOOM)));
  };

  return {
    vista,
    setVista,
    persona: elegida ? persona : TODOS,
    elegirPersona: (id: string) => { setPersona(id); setEscala(null); },
    opciones,
    visibles,
    mapa,
    lienzo,
    escala,
    acercar,
    ajustar: () => setEscala(null),
  };
}
