import type { RefObject } from 'react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { MapaRed, PuntoMapa } from '@/app/application/referidos/mapaRed';
import { dinero } from '@/app/utils/formatoRedReferidos';

interface Props {
  mapa: MapaRed;
  lienzo: RefObject<SVGSVGElement | null>;
  escala: number | null;
  onAcercar: (sentido: 1 | -1) => void;
  onAjustar: () => void;
  onElegir: (id: string) => void;
}

const recortar = (texto: string) => (texto.length > 18 ? `${texto.slice(0, 17)}…` : texto);

function Persona({ punto, onElegir }: { punto: PuntoMapa; onElegir: (id: string) => void }) {
  const elegir = punto.esRaiz ? undefined : () => onElegir(punto.id);
  return (
    <g
      transform={`translate(${punto.x} ${punto.y})`}
      role={elegir ? 'button' : undefined}
      tabIndex={elegir ? 0 : undefined}
      className={elegir ? 'cursor-pointer outline-none focus-visible:opacity-70' : undefined}
      onClick={elegir}
      onKeyDown={(evento) => {
        if (!elegir || (evento.key !== 'Enter' && evento.key !== ' ')) return;
        evento.preventDefault();
        elegir();
      }}
    >
      <title>{punto.titulo}</title>
      <circle r={24} strokeWidth={2} className={punto.esRaiz ? 'fill-primary stroke-primary/30' : 'fill-card stroke-primary/40'} />
      <text textAnchor="middle" dy="0.35em" className={`text-xs font-semibold ${punto.esRaiz ? 'fill-primary-foreground' : 'fill-foreground'}`}>
        {punto.iniciales}
      </text>
      <text textAnchor="middle" y={42} className="fill-foreground text-[11px] font-medium">{recortar(punto.titulo)}</text>
      <text textAnchor="middle" y={58} className="fill-muted-foreground text-[10px]">
        {punto.esRaiz ? 'Ganaste' : 'Generó'} {dinero(punto.monto)}
      </text>
    </g>
  );
}

export default function MapaRedReferidos({ mapa, lienzo, escala, onAcercar, onAjustar, onElegir }: Props) {
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex justify-end gap-2">
        <Button size="icon" aria-label="Alejar" onClick={() => onAcercar(-1)}><Minus className="h-4 w-4" /></Button>
        <Button size="icon" aria-label="Acercar" onClick={() => onAcercar(1)}><Plus className="h-4 w-4" /></Button>
        <Button size="icon" aria-label="Ajustar al ancho" onClick={onAjustar}><Maximize className="h-4 w-4" /></Button>
      </div>
      <div className="max-h-[520px] overflow-auto">
        <svg
          ref={lienzo}
          viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`}
          className="mx-auto block h-auto"
          style={escala === null ? { width: '100%', maxWidth: mapa.ancho } : { width: mapa.ancho * escala }}
        >
          {mapa.enlaces.map(({ id, desde, hasta }) => {
            const medio = (desde.y + hasta.y) / 2;
            return (
              <path
                key={id}
                d={`M ${desde.x} ${desde.y + 66} C ${desde.x} ${medio + 30}, ${hasta.x} ${medio}, ${hasta.x} ${hasta.y - 24}`}
                fill="none"
                strokeWidth={1.5}
                className="stroke-primary/40"
              />
            );
          })}
          {mapa.nodos.map((punto) => <Persona key={punto.id} punto={punto} onElegir={onElegir} />)}
        </svg>
      </div>
    </div>
  );
}
