import React, { useState } from 'react';
import { InterruptorCaptcha } from '@/app/modules/captcha/components/InterruptorCaptcha';
import { PanelClaves } from '@/app/modules/claves-sistema/components/PanelClaves';
import { Button } from '@/components/ui/button';
import { PanelDominios, type VistaDominios } from './PanelDominios';

export type PestanaParametrizacion = VistaDominios | 'claves';

const SECCIONES: { id: PestanaParametrizacion; texto: string }[] = [
  { id: 'parametros', texto: 'URLs parametrizadas' },
  { id: 'dominios', texto: 'Dominios' },
  { id: 'claves', texto: 'Claves (keys)' },
];

/** Parametrización central: dominios/URLs (apisdominios) y claves (clavessistema). Sirve en página o en diálogo. */
export function PanelParametrizacion({ inicial = 'parametros' }: { inicial?: PestanaParametrizacion }): React.ReactElement {
  const [seccion, setSeccion] = useState<PestanaParametrizacion>(inicial);
  return (
    <div className="w-full space-y-4">
      <InterruptorCaptcha />
      <nav aria-label="Secciones de parametrización" className="flex flex-wrap gap-2">
        {SECCIONES.map(({ id, texto }) => (
          <Button
            key={id}
            size="sm"
            variant={seccion === id ? 'default' : 'outline'}
            aria-pressed={seccion === id}
            onClick={() => setSeccion(id)}
          >
            {texto}
          </Button>
        ))}
      </nav>
      {seccion === 'claves' ? <PanelClaves /> : <PanelDominios vista={seccion} />}
    </div>
  );
}
