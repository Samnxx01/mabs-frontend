import React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { EstadoSincronizacion } from '../types/clavesSistema.types';

interface Props {
  titulo: string;
  estado: EstadoSincronizacion;
  sincronizando: boolean;
  onSincronizar: () => void;
}

/** Tarjeta de una sincronización desde el .env: cuántas faltan, cuándo se hizo y el botón para ejecutarla. */
export function TarjetaSincronizacion({ titulo, estado, sincronizando, onSincronizar }: Props): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      <div className="text-sm">
        <p className="font-medium">{titulo}</p>
        <p className="text-muted-foreground">
          {estado.realizada
            ? `Realizada ${estado.veces} vez/veces; la última el ${estado.ultimaEl ? new Date(estado.ultimaEl).toLocaleString() : '—'}. Repetirla es exclusivo del DIOS raíz.`
            : 'Aún no se ha realizado. Solo se puede ejecutar una vez.'}
          {' '}Pendientes: {estado.pendientes.length}.
        </p>
      </div>
      <Button onClick={onSincronizar} disabled={!estado.puedeSincronizar || !estado.pendientes.length || sincronizando}>
        {sincronizando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        Sincronizar desde .env
      </Button>
    </div>
  );
}
