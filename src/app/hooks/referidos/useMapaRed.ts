/**
 * @module
 * Estado visual del mapa de referidos: ramas abiertas, persona elegida, zoom y arrastre. No consulta datos.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { acercar, buscarPersona, disponerMapaRed, encuadrar, PERSONAS_POR_RAMA, type Encuadre } from '@/app/application/referidos/mapaRed';
import type { NodoReferido } from '@/app/services/referidos/redComisionesTipos';

/** Desplazamiento en píxeles a partir del cual un toque se considera arrastre y no selección. */
const UMBRAL_ARRASTRE = 5;

export function useMapaRed(arbol: NodoReferido[], { conReferidor, conInvitar }: { conReferidor: boolean; conInvitar: boolean }) {
  const [abiertas, setAbiertas] = useState<ReadonlySet<string>>(() => new Set());
  const [limites, setLimites] = useState<Record<string, number>>({});
  const [elegida, setElegida] = useState<string | null>(null);
  const [encuadre, setEncuadre] = useState<Encuadre>({ escala: 1, x: 0, y: 0 });
  const [arrastrando, setArrastrando] = useState(false);
  const [vista, setVista] = useState({ ancho: 0, alto: 0 });
  const vistaRef = useRef<HTMLDivElement | null>(null);
  const arrastre = useRef<{ x: number; y: number; origen: Encuadre; activo: boolean } | null>(null);

  const mapa = useMemo(() => disponerMapaRed(arbol, { conReferidor, conInvitar, abiertas, limites }),
    [arbol, conReferidor, conInvitar, abiertas, limites]);

  useEffect(() => {
    const elemento = vistaRef.current;
    if (!elemento) return;
    const medir = () => setVista({ ancho: elemento.clientWidth, alto: elemento.clientHeight });
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  // Se reencuadra cuando cambia el tamaño del mapa (rama abierta, persona nueva); un cambio de importes respeta el zoom.
  const centrar = () => { if (vista.ancho) setEncuadre(encuadrar(mapa, vista)); };
  const centrarRef = useRef(centrar);
  useEffect(() => { centrarRef.current = centrar; });
  useEffect(() => { centrarRef.current(); }, [mapa.ancho, mapa.alto, vista]);

  /** Elegir abre su rama; volver a tocar a la persona elegida la pliega o despliega. */
  const elegirPersona = useCallback((clave: string) => {
    setAbiertas(previas => {
      const siguientes = new Set(previas);
      if (elegida === clave && previas.has(clave)) siguientes.delete(clave); else siguientes.add(clave);
      return siguientes;
    });
    setElegida(clave);
  }, [elegida]);

  const verMas = useCallback((rama: string) =>
    setLimites(previos => ({ ...previos, [rama]: (previos[rama] ?? PERSONAS_POR_RAMA) + PERSONAS_POR_RAMA })), []);

  const zoom = (factor: number) => setEncuadre(actual => acercar(actual, factor, vista));

  const eventosArrastre = {
    onPointerDown: (evento: PointerEvent<HTMLDivElement>) => {
      if (evento.button === 0) arrastre.current = { x: evento.clientX, y: evento.clientY, origen: encuadre, activo: false };
    },
    onPointerMove: (evento: PointerEvent<HTMLDivElement>) => {
      const actual = arrastre.current;
      if (!actual) return;
      const dx = evento.clientX - actual.x;
      const dy = evento.clientY - actual.y;
      if (!actual.activo) {
        if (Math.hypot(dx, dy) < UMBRAL_ARRASTRE) return;
        actual.activo = true;
        // Capturar solo al arrastrar: así un toque simple sigue llegando al botón de la persona.
        evento.currentTarget.setPointerCapture(evento.pointerId);
        setArrastrando(true);
      }
      setEncuadre({ ...actual.origen, x: actual.origen.x + dx, y: actual.origen.y + dy });
    },
    onPointerUp: () => { arrastre.current = null; setArrastrando(false); },
    onPointerCancel: () => { arrastre.current = null; setArrastrando(false); },
    onPointerLeave: () => { if (!arrastre.current?.activo) arrastre.current = null; },
  };

  return { mapa, encuadre, arrastrando, vistaRef, eventosArrastre, abiertas, elegida, persona: buscarPersona(arbol, elegida),
    elegirPersona, cerrarDetalle: () => setElegida(null), verMas, zoom, centrar };
}
