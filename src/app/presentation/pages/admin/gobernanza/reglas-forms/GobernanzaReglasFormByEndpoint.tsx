import React from 'react';

import {
  resolverReglasFormComponent,
  resolverReglasFormPorEndpoint,
} from './gobernanzaReglasFormResolver';
import { ReglasListarTenantForm } from './ReglasListarTenantForm';
import type { GobernanzaReglasFormProps } from './types';

export type GobernanzaReglasFormByEndpointProps = GobernanzaReglasFormProps & {
  formularioComponent?: string | null;
};

/** Resolución por componente en gobernanzaModuloConfigs / gobernanzaModuloTipos o por endpointId. */
export function GobernanzaReglasFormByEndpoint({
  formularioComponent,
  embeddedApiForm,
  endpoint,
  ...props
}: GobernanzaReglasFormByEndpointProps): React.ReactElement {
  // El endpoint operativo es autoritativo. El componente parametrizado queda como
  // fallback para configuraciones antiguas que todavía no guardan endpointId.
  const Form =
    resolverReglasFormPorEndpoint(endpoint?.id)
    ?? resolverReglasFormComponent(formularioComponent)
    ?? ReglasListarTenantForm;

  return (
    <Form
      embeddedApiForm={embeddedApiForm}
      endpoint={endpoint}
      formularioComponent={formularioComponent}
      {...props}
    />
  );
}
