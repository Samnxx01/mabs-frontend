import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ReglasTgPanel } from '../reglas-tg';

/** Reglas de Tenant Global: usa el módulo reglas-tg (independiente del motor SA / DIOS). */
export function ReglasCrearGlobalForm(props: GobernanzaReglasFormProps): React.ReactElement {
  return (
    <ReglasFormShell
      {...props}
      embeddedApiForm={<ReglasTgPanel modo="crear" />}
      eyebrow="Crear regla de Tenant Global"
      hint="Selecciona el Tenant Global destino. La regla queda asociada a ese TG y se valida contra el techo de su tenant padre."
    />
  );
}
