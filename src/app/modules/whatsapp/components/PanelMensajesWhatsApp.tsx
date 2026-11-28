import React from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useMensajesWhatsApp } from '../hooks/useMensajesWhatsApp';

const ejecutar = async (accion: () => Promise<void>, exito: string) => {
  try {
    await accion();
    toast.success(exito);
  } catch (e) {
    toast.error(e instanceof Error ? e.message : 'No se pudo completar la operación.');
  }
};

/** Lo que el webhook recibe (mensajes y estados de entrega) y el envío a través del backend. */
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

      <form
        className="space-y-2 rounded-md border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void ejecutar(vm.enviar, 'Mensaje aceptado por Meta.');
        }}
      >
        <Input
          inputMode="tel"
          aria-label="Teléfono con indicativo"
          placeholder="Teléfono con indicativo (573001234567)"
          value={vm.formulario.telefono}
          onChange={(e) => vm.cambiar('telefono', e.target.value)}
        />
        <Textarea
          aria-label="Texto del mensaje"
          placeholder="Texto del mensaje"
          maxLength={4096}
          disabled={Boolean(vm.formulario.plantilla.trim())}
          value={vm.formulario.texto}
          onChange={(e) => vm.cambiar('texto', e.target.value)}
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Nombre de la plantilla"
            placeholder="Plantilla (opcional)"
            value={vm.formulario.plantilla}
            onChange={(e) => vm.cambiar('plantilla', e.target.value)}
          />
          <Input
            className="sm:w-28"
            aria-label="Idioma de la plantilla"
            value={vm.formulario.idioma}
            onChange={(e) => vm.cambiar('idioma', e.target.value)}
          />
          <Button type="submit" disabled={!vm.puedeEnviar || vm.enviando}>
            {vm.enviando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Enviar
          </Button>
        </div>
      </form>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      <ul className="max-h-96 divide-y overflow-y-auto rounded-md border">
        {vm.mensajes.length === 0 ? <li className="p-3 text-sm text-muted-foreground">Aún no hay mensajes.</li> : null}
        {vm.mensajes.map((mensaje) => (
          <li key={mensaje.wamid} className="space-y-1 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {mensaje.direccion === 'ENTRANTE' ? 'De' : 'Para'} {mensaje.nombreContacto || mensaje.telefono}
              </p>
              <div className="flex items-center gap-2">
                {mensaje.estado ? (
                  <Badge variant={mensaje.estado === 'failed' ? 'destructive' : 'secondary'}>{mensaje.estado}</Badge>
                ) : null}
                <span className="text-xs text-muted-foreground">{new Date(mensaje.fechaMensaje).toLocaleString()}</span>
              </div>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm">{mensaje.texto || `[${mensaje.tipo || 'sin contenido'}]`}</p>
            {mensaje.error ? <p className="text-xs text-destructive">{mensaje.error}</p> : null}
            {mensaje.direccion === 'ENTRANTE' ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => vm.cambiar('telefono', mensaje.telefono)}>Responder</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void ejecutar(() => vm.marcarLeido(mensaje.wamid), 'Marcado como leído.')}
                >
                  Marcar leído
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
