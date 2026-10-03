import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ReglasTgPanel } from '../reglas-tg';

/** Reglas de Tenant Global: usa el módulo reglas-tg (independiente del motor SA / DIOS). */
export function ReglasDesactivarGlobalForm(props: GobernanzaReglasFormProps): React.ReactElement {
  return (
    <ReglasFormShell
      {...props}
      embeddedApiForm={<ReglasTgPanel modo="desactivar" />}
      eyebrow="Desactivar regla de Tenant Global"
      hint="Desactivación reversible de la regla del Tenant Global."
    />
  );
}
