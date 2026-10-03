import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ReglasTgPanel } from '../reglas-tg';

/** Reglas de Tenant Global: usa el módulo reglas-tg (independiente del motor SA / DIOS). */
export function ReglasActualizarGlobalForm(props: GobernanzaReglasFormProps): React.ReactElement {
  return (
    <ReglasFormShell
      {...props}
      embeddedApiForm={<ReglasTgPanel modo="actualizar" />}
      eyebrow="Actualizar regla de Tenant Global"
      hint="Elige el Tenant Global y su regla. Solo reglas TG: la regla SA / DIOS no se toca desde aquí."
    />
  );
}
