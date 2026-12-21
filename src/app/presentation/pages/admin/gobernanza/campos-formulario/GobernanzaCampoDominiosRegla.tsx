import type { GobernanzaCampoProps } from './GobernanzaCampoProps';
import { SelectorDominiosRegla } from '../SelectorDominiosRegla';

/** Campo de selección múltiple de los dominios de una regla. */
export function GobernanzaCampoDominiosRegla({ contexto, endpoint, field }: Pick<GobernanzaCampoProps, 'contexto' | 'endpoint' | 'field'>) {
  const { getFieldValue, setFieldValue } = contexto;
  return (
    <SelectorDominiosRegla
      etiqueta={field.label}
      paraTenant={endpoint.id === 'tenant-actualizar-global'}
      valor={getFieldValue(endpoint.id, field.name)}
      onChange={(valor) => setFieldValue(endpoint.id, field.name, valor)}
    />
  );
}
