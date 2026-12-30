/**
 * Botón «Ayuda» del formulario de sucursal con el contenido real de cada campo. Su id contiene «ayuda» para que
 * `DialogContent` no agregue la ayuda genérica. Solo presentación; el contenido vive en `contenidoAyudaSucursal.ts`.
 * EN: Help button of the branch form (presentation only).
 */
import * as React from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AYUDA_SUCURSAL } from './contenidoAyudaSucursal';

export default function AyudaSucursal({ id }: { id: string }) {
  const [abierta, setAbierta] = React.useState(false);
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button id={id} type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" aria-expanded={abierta}
          aria-label="Ayuda: sucursal" title="Ayuda: sucursal" onClick={() => setAbierta((v) => !v)}>
          <CircleHelp className="h-3.5 w-3.5" />Ayuda
        </Button>
      </div>
      {abierta ? (
        <div className="max-h-80 space-y-3 overflow-y-auto rounded-md border border-info/30 bg-info/10 p-3 text-left text-sm">
          {AYUDA_SUCURSAL.map((bloque) => (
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
