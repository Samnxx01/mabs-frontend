import React from 'react';
import { useCodigoBarrasSvg } from '@/app/hooks/inventario/useCodigoBarrasSvg';
import type { FormatoCodigoBarras } from '@/app/services/inventario/codigoBarrasRender';
export { imprimirCodigoBarrasSku, imprimirMultiplesCodigosBarras } from '@/app/hooks/inventario/imprimirCodigosBarras';
export { crearSvgCodigoBarras, inferirFormatoCodigoBarras, renderCodigoBarrasEnSvg, type FormatoCodigoBarras } from '@/app/services/inventario/codigoBarrasRender';
export { generarCodigoBarrasDesdeSkú, getProductoId, normalizarCodigoBarrasAlfanumerico } from '@/app/services/inventario/inventarioBarcodeService';

/** Renderiza una vista previa SVG; la generacion del codigo pertenece al servicio compartido. */
export const BarcodePreview = ({
  codigo,
  formato,
}: {
  codigo?: string;
  formato?: FormatoCodigoBarras | null;
}): React.ReactElement => {
  const { svgRef, clean } = useCodigoBarrasSvg(codigo, formato);

  if (!clean) return <span className="text-xs text-muted-foreground">Sin codigo</span>;

  return (
    <div className="space-y-1">
      <svg
        ref={svgRef}
        className="h-10 w-40 rounded bg-white px-1 text-slate-950"
        aria-label={`Codigo de barras ${clean}`}
      />
      <p className="font-mono text-[10px] leading-none tracking-wide">{clean}</p>
    </div>
  );
};
