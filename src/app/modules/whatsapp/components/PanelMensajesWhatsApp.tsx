import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useMensajesWhatsApp } from '../hooks/useMensajesWhatsApp';
import { FormularioEnvioWhatsApp } from './FormularioEnvioWhatsApp';
import { ListaMensajesWhatsApp } from './ListaMensajesWhatsApp';

/** Integración con Meta en vivo: lo que entra por el webhook y lo que se envía. */
export function PanelMensajesWhatsApp(): React.ReactElement {
  const vm = useMensajesWhatsApp();

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-base font-semibold">Mensajes (webhook)</h3>
        <p className="text-sm text-muted-foreground">
          El texto libre solo se entrega dentro de las 24 horas siguientes al último mensaje del cliente; fuera de ese plazo
          usa una plantilla aprobada.
        </p>
      </div>
      <FormularioEnvioWhatsApp vm={vm} />
      {vm.error ? (
        <Alert variant="destructive">
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}
      <ListaMensajesWhatsApp vm={vm} />
    </section>
  );
}
