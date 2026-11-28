import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ConfiguracionWhatsAppVM, FilaClaveVM } from '../hooks/useConfiguracionWhatsApp';

/** Una API key: estado, activación y captura del valor (solo escritura). */
export function FilaClaveWhatsApp({ fila, vm }: { fila: FilaClaveVM; vm: ConfiguracionWhatsAppVM }): React.ReactElement {
  return (
    <li className="space-y-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-all font-mono text-sm font-medium">{fila.nombre}</p>
          <p className="text-xs text-muted-foreground">{fila.ayuda}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={fila.etiqueta.variante}>{fila.etiqueta.texto}</Badge>
          <Button size="sm" variant="outline" disabled={vm.bloqueado} onClick={fila.editar}>{fila.textoEditar}</Button>
          {fila.puedeActivar ? (
            <Button size="sm" variant="ghost" disabled={vm.bloqueado} onClick={fila.alternar}>{fila.textoEstado}</Button>
          ) : null}
        </div>
      </div>

      {fila.editando ? (
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); fila.guardar(); }}>
          <Input
            type="password"
            autoComplete="new-password"
            autoFocus
            aria-label={`Nuevo valor de ${fila.nombre}`}
            placeholder="Pega el valor"
            value={vm.valor}
            onChange={(e) => vm.setValor(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={!vm.puedeGuardar}>Guardar</Button>
          <Button type="button" size="sm" variant="ghost" onClick={vm.cancelar}>Cancelar</Button>
        </form>
      ) : null}
    </li>
  );
}
