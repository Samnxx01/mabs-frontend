import React from 'react';
import type { CamposGobernanza } from './GobernanzaCamposTypes';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import { SelectorDominiosRegla } from './SelectorDominiosRegla';

/** Campo `dominiosRegla`; devuelve `undefined` para los demás tipos. */
export function renderCampoDominiosRegla(campos: CamposGobernanza, field: EndpointSpec['fields'][number]): React.ReactNode | undefined {
  if (field.type !== 'dominiosRegla') return undefined;
  const { endpoint, getFieldValue, setFieldValue } = campos;
  return (
    <SelectorDominiosRegla
      key={field.name}
      etiqueta={field.label}
      valor={getFieldValue(endpoint.id, field.name)}
      onChange={(valor) => setFieldValue(endpoint.id, field.name, valor)}
    />
  );
}
