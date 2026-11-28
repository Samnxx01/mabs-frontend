import React from 'react';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useConfiguracionWhatsApp } from '../hooks/useConfiguracionWhatsApp';
import { FilaClaveWhatsApp } from './FilaClaveWhatsApp';

/** API keys de WhatsApp y prueba de conexión con Meta. Solo presenta: la lógica está en el hook. */
export function PanelConfiguracionWhatsApp(): React.ReactElement {
  const vm = useConfiguracionWhatsApp();

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-base font-semibold">Configuración (API keys)</h3>
        <p className="text-sm text-muted-foreground">
          Los valores se guardan cifrados y no se vuelven a mostrar. Después de guardar hay que activar cada clave.
        </p>
      </div>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las claves</AlertTitle>
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      <ul className="divide-y rounded-md border">
        {vm.filas.map((fila) => <FilaClaveWhatsApp key={fila.nombre} fila={fila} vm={vm} />)}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={vm.consultando} onClick={vm.probar}>
          {vm.consultando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Probar conexión
        </Button>
        <Button size="sm" variant="outline" disabled={vm.consultando} onClick={vm.suscribir}>Suscribir webhook</Button>
      </div>

      {vm.conexion ? (
        <Alert variant={vm.conexion.conProblemas ? 'destructive' : 'default'}>
          <AlertTitle>{vm.conexion.titulo}</AlertTitle>
          <AlertDescription className="space-y-1 break-all">
            {vm.conexion.lineas.map((linea) => <p key={linea}>{linea}</p>)}
          </AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
