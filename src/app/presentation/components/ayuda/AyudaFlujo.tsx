/**
 * Botón «Ayuda» reutilizable que despliega la explicación real de un flujo (qué valida y qué hace el sistema).
 * Su `id` debe contener «ayuda» para que `DialogContent` no agregue la ayuda genérica. Solo presentación:
 * el contenido llega por props desde los registros puros de `contenidos/`.
 * EN: Reusable help button that shows the real explanation of a flow (presentation only).
 */
import * as React from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BloqueAyuda } from './contenidos/tipos';

export interface AyudaFlujoProps {
  /** Id del botón; debe contener «ayuda». EN: button id, must contain «ayuda». */
  id: string;
  /** Nombre corto del flujo para la etiqueta accesible. EN: short flow name. */
  tema: string;
  /** Bloques de explicación. EN: help blocks. */
  bloques: readonly BloqueAyuda[];
}

export default function AyudaFlujo({ id, tema, bloques }: AyudaFlujoProps) {
  const [abierta, setAbierta] = React.useState(false);
  const etiqueta = `Ayuda: ${tema}`;
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button id={id} type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" aria-expanded={abierta}
          aria-label={etiqueta} title={etiqueta} onClick={() => setAbierta((v) => !v)}>
          <CircleHelp className="h-3.5 w-3.5" />Ayuda
        </Button>
      </div>
      {abierta ? (
        <div className="max-h-80 space-y-3 overflow-y-auto rounded-md border border-info/30 bg-info/10 p-3 text-left text-sm">
          {bloques.map((bloque) => (
            <div key={bloque.titulo} className="space-y-1">
              <p className="font-medium">{bloque.titulo}</p>
              <ul className="list-disc space-y-0.5 pl-5 text-xs">
                {bloque.puntos.map((punto) => <li key={punto}>{punto}</li>)}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
