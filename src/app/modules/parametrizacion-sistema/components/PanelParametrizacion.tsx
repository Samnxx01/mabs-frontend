import React, { useState } from 'react';
import { InterruptorCaptcha } from '@/app/modules/captcha/components/InterruptorCaptcha';
import { PanelClaves } from '@/app/modules/claves-sistema/components/PanelClaves';
import { PanelConfiguracionWhatsApp } from '@/app/modules/whatsapp/components/PanelConfiguracionWhatsApp';
import { PanelMensajesWhatsApp } from '@/app/modules/whatsapp/components/PanelMensajesWhatsApp';
import { Button } from '@/components/ui/button';
import { PanelDominios, type VistaDominios } from './PanelDominios';

export type PestanaParametrizacion = VistaDominios | 'claves' | 'whatsapp';

const SECCIONES: { id: PestanaParametrizacion; texto: string }[] = [
  { id: 'parametros', texto: 'URLs parametrizadas' },
  { id: 'dominios', texto: 'Dominios' },
  { id: 'claves', texto: 'Claves (keys)' },
  { id: 'whatsapp', texto: 'WhatsApp' },
];

/** Parametrización central: dominios/URLs (apisdominios) claves (clavessistema) y WhatsApp. Sirve en página o en diálogo. */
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
      {seccion === 'claves' ? <PanelClaves /> : null}
      {seccion === 'whatsapp' ? (
        <div className="space-y-6">
          <PanelConfiguracionWhatsApp />
          <PanelMensajesWhatsApp />
        </div>
      ) : null}
      {seccion !== 'claves' && seccion !== 'whatsapp' ? <PanelDominios vista={seccion} /> : null}
    </div>
  );
}
