import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ReglasTgPanel } from '../reglas-tg';

/** Reglas de Tenant Global: usa el módulo reglas-tg (independiente del motor SA / DIOS). */
export function ReglasEliminarGlobalForm(props: GobernanzaReglasFormProps): React.ReactElement {
  return (
    <ReglasFormShell
      {...props}
      embeddedApiForm={<ReglasTgPanel modo="eliminar" />}
      eyebrow="Eliminar regla de Tenant Global"
      hint="Eliminación definitiva de la regla del Tenant Global."
    />
  );
}
