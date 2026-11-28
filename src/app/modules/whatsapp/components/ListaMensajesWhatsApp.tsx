import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { MensajesWhatsAppVM } from '../hooks/useMensajesWhatsApp';

/** Mensajes enviados y recibidos con su estado de entrega. */
export function ListaMensajesWhatsApp({ vm }: { vm: MensajesWhatsAppVM }): React.ReactElement {
  return (
    <ul className="max-h-96 divide-y overflow-y-auto rounded-md border">
      {vm.sinMensajes ? <li className="p-3 text-sm text-muted-foreground">Aún no hay mensajes.</li> : null}
      {vm.filas.map((fila) => (
        <li key={fila.id} className="space-y-1 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">{fila.titulo}</p>
            <div className="flex items-center gap-2">
              {fila.estado ? <Badge variant={fila.variante}>{fila.estado}</Badge> : null}
              <span className="text-xs text-muted-foreground">{fila.fecha}</span>
            </div>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm">{fila.contenido}</p>
          {fila.error ? <p className="text-xs text-destructive">{fila.error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {fila.puedeResponder ? <Button size="sm" variant="ghost" onClick={fila.responder}>Responder</Button> : null}
            {fila.puedeMarcarLeido ? <Button size="sm" variant="ghost" onClick={fila.marcarLeido}>Marcar leído</Button> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
