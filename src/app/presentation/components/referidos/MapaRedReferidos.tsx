import { Minus, Plus, Scan, UserPlus, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ALTO_NODO, ANCHO_NODO, iniciales, nombrePersona, type NodoMapa } from '@/app/application/referidos/mapaRed';
import { useMapaRed } from '@/app/hooks/referidos/useMapaRed';
import type { NodoReferido, RespuestaArbol } from '@/app/services/referidos/redComisionesTipos';
import { dinero } from '@/app/utils/formatoComisionesRed';
import { cn } from '@/lib/utils';
import DetalleNodoReferido from './DetalleNodoReferido';
import RenovacionesReferido from './RenovacionesReferido';

type Props = { arbol: NodoReferido[]; referidor?: RespuestaArbol['referidor']; ganancia: number; onInvitar?: () => void };

const CIRCULO = 'flex shrink-0 items-center justify-center rounded-full font-semibold transition-shadow';
const personas = (total: number) => `${total} ${total === 1 ? 'referido' : 'referidos'}`;

/** Contenido de una persona del mapa: avatar con iniciales, nombre y una línea de detalle. */
function Persona({ texto, titulo, detalle, circulo }: { texto: string; titulo: string; detalle: string; circulo: string }) {
  return <>
    <span aria-hidden="true" className={cn(CIRCULO, 'h-12 w-12 text-sm', circulo)}>{texto}</span>
    <span className="w-full shrink-0 truncate px-1 text-xs font-semibold" title={titulo}>{titulo}</span>
    <span className="w-full shrink-0 truncate text-[11px] text-muted-foreground">{detalle}</span>
  </>;
}

/**
 * Mapa interactivo de la red: referidor arriba, el usuario en el centro y sus referidos debajo. Solo presentación;
 * la disposición sale de mapaRed y el estado visual de useMapaRed.
 */
export default function MapaRedReferidos({ arbol, referidor, ganancia, onInvitar }: Props) {
  const { mapa, encuadre, arrastrando, vistaRef, eventosArrastre, abiertas, elegida, persona, elegirPersona, cerrarDetalle,
    verMas, zoom, centrar } = useMapaRed(arbol, { conReferidor: Boolean(referidor), conInvitar: Boolean(onInvitar) });
  const movimiento = arrastrando ? '' : 'transition-all duration-300 motion-reduce:transition-none';

  const contenido = (nodo: NodoMapa) => {
    const boton = 'flex h-full w-full flex-col items-center gap-1 rounded-xl p-1.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring';
    if (nodo.tipo === 'referidor' && referidor) return <div className={boton}>
      <Persona texto={iniciales(referidor.nombre || referidor.correo)} titulo={referidor.nombre || referidor.correo} detalle="Tu referidor" circulo="border-2 border-border bg-card text-muted-foreground" />
    </div>;
    if (nodo.tipo === 'propio') return <div className={boton}>
      <Persona texto="Tú" titulo="Tu red" detalle={`Ganaste ${dinero(ganancia)}`} circulo="bg-primary text-primary-foreground shadow-md ring-4 ring-primary/20" />
    </div>;
    if (nodo.tipo === 'invitar') return <button type="button" className={boton} onClick={onInvitar}>
      <span className={cn(CIRCULO, 'h-12 w-12 border-2 border-dashed border-primary/60 bg-card text-primary')}><UserPlus className="h-5 w-5" /></span>
      <span className="text-xs font-semibold">Invitar</span>
    </button>;
    if (nodo.tipo === 'mas') return <button type="button" className={boton} onClick={() => verMas(nodo.rama!)} aria-label={`Mostrar más: faltan ${personas(nodo.ocultos!)}`}>
      <span className={cn(CIRCULO, 'h-12 w-12 border-2 border-dashed border-border bg-card text-sm')}>+{nodo.ocultos}</span>
      <span className="text-xs font-semibold">Ver más</span>
    </button>;
    const datos = nodo.persona!;
    const nombre = nombrePersona(datos);
    const total = datos.referidos.length;
    return <button type="button" className={cn(boton, 'hover:bg-primary/5', elegida === nodo.clave && 'bg-primary/10')} onClick={() => elegirPersona(nodo.clave)}
      aria-expanded={total ? abiertas.has(nodo.clave) : undefined} aria-pressed={elegida === nodo.clave}
      aria-label={`${nombre}, nivel ${datos.nivel}, ganó ${dinero(datos.ganadoComoReferidor || 0)}, ${personas(total)}`}>
      <Persona texto={iniciales(nombre)} titulo={nombre} detalle={`Ganó ${dinero(datos.ganadoComoReferidor || 0)}`}
        circulo={cn('border-2 bg-card text-primary', elegida === nodo.clave ? 'border-primary shadow-md' : 'border-primary/40', datos.origenHistorico && 'border-dashed')} />
      {total > 0 && <span className="shrink-0 rounded-full bg-primary/10 px-2 text-[10px] font-medium text-primary">{abiertas.has(nodo.clave) ? 'Ocultar' : personas(total)}</span>}
    </button>;
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <div ref={vistaRef} {...eventosArrastre} role="group" aria-label="Mapa de tu red de referidos"
          className={cn('relative h-[440px] max-h-[60vh] touch-none select-none overflow-hidden rounded-xl border border-border bg-card/60', arrastrando ? 'cursor-grabbing' : 'cursor-grab')}>
          <div className={cn('absolute left-0 top-0 origin-top-left', movimiento)}
            style={{ width: mapa.ancho, height: mapa.alto, transform: `translate(${encuadre.x}px, ${encuadre.y}px) scale(${encuadre.escala})` }}>
            <svg aria-hidden="true" width={mapa.ancho} height={mapa.alto} className="absolute inset-0 overflow-visible text-primary/40">
              {mapa.enlaces.map(enlace => <path key={enlace.clave} className={movimiento} d={enlace.trazo} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray={enlace.historico ? '5 5' : undefined} />)}
            </svg>
            {mapa.nodos.map(nodo => <div key={nodo.clave} className={cn('absolute animate-in fade-in zoom-in-95 motion-reduce:animate-none', movimiento)}
              style={{ left: nodo.x - ANCHO_NODO / 2, top: nodo.y, width: ANCHO_NODO, height: ALTO_NODO }}>{contenido(nodo)}</div>)}
          </div>
        </div>
        <div className="absolute right-2 top-2 flex gap-1">
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Alejar" onClick={() => zoom(1 / 1.25)}><Minus className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Acercar" onClick={() => zoom(1.25)}><Plus className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label="Centrar" onClick={centrar}><Scan className="h-4 w-4" /></Button>
        </div>
      </div>
      {!persona ? <p className="text-xs text-muted-foreground">
        {arbol.length ? 'Toca a una persona para ver sus comisiones y a quienes invitó. Arrastra para moverte.' : 'Aún no tienes referidos registrados.'}
      </p> : (
        <section aria-label={`Detalle de ${nombrePersona(persona)}`} aria-live="polite" className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{nombrePersona(persona)}</p>
              <p className="truncate text-xs text-muted-foreground">{persona.origenHistorico ? 'Registro histórico de comisión; padre directo sin confirmar'
                : `Lo invitó ${persona.padreReferidor?.correo || persona.padreReferidor?.nombre || 'alguien sin datos disponibles'}`}</p>
            </div>
            <Badge variant="outline">Nivel {persona.nivel}</Badge>
            <RenovacionesReferido persona={persona.usuario.correo || nombrePersona(persona)} renovaciones={persona.renovaciones || []} />
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Cerrar detalle" onClick={cerrarDetalle}><X className="h-4 w-4" /></Button>
          </div>
          <DetalleNodoReferido key={elegida} nodo={persona} nombre={nombrePersona(persona)} />
        </section>
      )}
    </div>
  );
}
