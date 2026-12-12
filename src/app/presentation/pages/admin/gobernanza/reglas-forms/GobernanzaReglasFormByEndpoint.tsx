import React from 'react';
import { useLocation } from 'react-router-dom';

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
  // «Reglas SA» comparte endpoint con «Reglas TG»: el componente explícito del módulo SA manda sobre el endpoint.
  const { pathname } = useLocation();
  const esFormularioSa =
    String(formularioComponent || '').trim() === 'ReglasActualizarSaAlcancePanel'
    || (endpoint?.id === 'tenant-actualizar-global-reglas' && /\/reglas-sa(\/|$)/i.test(pathname));
  const Form =
    (esFormularioSa ? resolverReglasFormComponent('ReglasActualizarSaAlcancePanel') : null)
    ?? resolverReglasFormPorEndpoint(endpoint?.id)
    ?? resolverReglasFormComponent(formularioComponent)
    ?? ReglasListarTenantForm;

  return (
    // eslint-disable-next-line react-hooks/static-components -- falso positivo: Form sale de registros de módulo fijos (resolvers por endpoint/nombre), no se crea en el render.
    <Form
      embeddedApiForm={embeddedApiForm}
      endpoint={endpoint}
      formularioComponent={formularioComponent}
      {...props}
    />
  );
}
