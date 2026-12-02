import React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { MensajesWhatsAppVM } from '../hooks/useMensajesWhatsApp';

/** Envío de texto libre o plantilla. */
export function FormularioEnvioWhatsApp({ vm }: { vm: MensajesWhatsAppVM }): React.ReactElement {
  return (
    <form className="space-y-2 rounded-md border p-3" onSubmit={(e) => { e.preventDefault(); vm.enviar(); }}>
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
        disabled={vm.usaPlantilla}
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
        <Button type="submit" disabled={!vm.puedeEnviar}>
          {vm.enviando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Enviar
        </Button>
      </div>
    </form>
  );
}
