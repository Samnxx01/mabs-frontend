import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ENDPOINT_ID_BY_REGLAS_COMPONENT } from './gobernanzaReglasFormRegistry';
import { ParametrosGobernanzaWithRouting } from "../ParametrosGobernanzaWithRouting";

const ENDPOINT_ID = ENDPOINT_ID_BY_REGLAS_COMPONENT.ReglasActualizarSaAlcancePanel;

/** Actualizar reglas del módulo «Reglas SA»: conserva el flujo SA (alcance por SuperAdmin). No usa el módulo reglas-tg. */
export function ReglasActualizarSaForm(props: GobernanzaReglasFormProps): React.ReactElement {
  if (!props.embeddedApiForm) return (
    <ParametrosGobernanzaWithRouting mode="full" initialSection="reglas" lockedSection="reglas" allowedEndpointIds={[ENDPOINT_ID]} initialEndpointId={ENDPOINT_ID} singleFormInline />
  );
  return (
    <ReglasFormShell
      {...props}
      eyebrow="Actualizar reglas SA"
      hint="PUT de regla con header x-regla-id, acotado al alcance del SuperAdmin."
    />
  );
}
