import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

const MASCARA = '••••••••';

interface Props {
  valor: string;
  /** El backend no entregó el valor (usuario que no es DIOS raíz): no hay nada que mostrar. */
  bloqueado?: boolean;
}

/** Valor de apisdominios oculto por defecto, con botón para verlo. */
export function ValorEnmascarado({ valor, bloqueado = false }: Props): React.ReactElement {
  const [visible, setVisible] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <p className="break-all font-mono text-xs text-muted-foreground">{visible && !bloqueado ? valor : MASCARA}</p>
      {bloqueado ? null : (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-6 px-1"
          aria-pressed={visible}
          aria-label={visible ? 'Ocultar valor' : 'Mostrar valor'}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </Button>
      )}
    </div>
  );
}
