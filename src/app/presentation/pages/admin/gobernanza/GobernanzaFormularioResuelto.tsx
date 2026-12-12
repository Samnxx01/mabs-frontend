import type { ComponentType, ReactElement } from 'react';

interface GobernanzaFormularioResueltoProps<P extends object> {
  /** Formulario ya resuelto desde un registro fijo (por nombre de componente o por endpoint). */
  componente: ComponentType<P>;
  /** Propiedades que se le entregan al formulario. */
  propiedades: P;
}

/**
 * Renderiza un formulario que el llamador resolvió desde un registro de módulo fijo. Recibir el componente como
 * propiedad evita que el llamador renderice como JSX una variable obtenida de una función dentro de su propio render
 * (lo que `react-hooks/static-components` no puede distinguir de un componente creado en cada render).
 */
export function GobernanzaFormularioResuelto<P extends object>({ componente: Componente, propiedades }: GobernanzaFormularioResueltoProps<P>): ReactElement {
  return <Componente {...propiedades} />;
}
