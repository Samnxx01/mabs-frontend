import React from 'react';
import { PanelParametrizacion, type PestanaParametrizacion } from '../components/PanelParametrizacion';

/** Pantalla central de parametrización de dominios, URLs y claves. */
export default function ParametrizacionSistemaPage({ inicial }: { inicial?: PestanaParametrizacion }): React.ReactElement {
  return (
    <div className="space-y-4 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">Parametrización del sistema</h1>
      <PanelParametrizacion inicial={inicial} />
    </div>
  );
}
