import React, { useCallback, useState } from 'react';
import { AlertTriangle, Loader2, ShieldQuestion } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface Confirmacion {
  titulo: string;
  descripcion: string;
  /** Nombres afectados, para revisarlos antes de aceptar. */
  elementos?: string[];
  /** Consecuencia que conviene leer. */
  aviso?: string;
  textoConfirmar: string;
  /** Borrados o apagados de protección. */
  peligro?: boolean;
  /** Debe avisar su propio resultado; el modal solo espera y se cierra. */
  accion: () => Promise<unknown>;
}

/**
 * Modal de confirmación de los CRUD de parametrización (reemplaza a `window.confirm`). Devuelve `pedir` para abrirlo y
 * `dialogo` para montarlo una vez en el componente.
 */
export function useConfirmacion(): { pedir: (datos: Confirmacion) => void; dialogo: React.ReactElement } {
  const [actual, setActual] = useState<Confirmacion | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const pedir = useCallback((datos: Confirmacion) => setActual(datos), []);

  const confirmar = async () => {
    if (!actual) return;
    setOcupado(true);
    try {
      await actual.accion();
    } finally {
      setOcupado(false);
      setActual(null);
    }
  };

  const Icono = actual?.peligro ? AlertTriangle : ShieldQuestion;
  const dialogo = (
    <AlertDialog open={actual !== null} onOpenChange={(abierto) => { if (!abierto && !ocupado) setActual(null); }}>
      <AlertDialogContent className="data-[size=default]:max-w-md data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Icono className={actual?.peligro ? 'h-5 w-5 shrink-0 text-destructive' : 'h-5 w-5 shrink-0 text-primary'} />
            {actual?.titulo}
          </AlertDialogTitle>
          <AlertDialogDescription>{actual?.descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        {actual?.elementos?.length ? (
          <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto rounded-md border bg-muted/30 p-2">
            {actual.elementos.map((elemento) => (
              <Badge key={elemento} variant="outline" className="break-all font-mono text-[11px] font-normal">{elemento}</Badge>
            ))}
          </div>
        ) : null}
        {actual?.aviso ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm">{actual.aviso}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={ocupado}>Cancelar</AlertDialogCancel>
          <Button variant={actual?.peligro ? 'destructive' : 'default'} disabled={ocupado} onClick={() => void confirmar()}>
            {ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {actual?.textoConfirmar}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { pedir, dialogo };
}
