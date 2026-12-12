import { useEffect, useRef } from 'react';
import {
  inferirFormatoCodigoBarras,
  renderCodigoBarrasEnSvg,
  type FormatoCodigoBarras,
} from '@/app/services/inventario/codigoBarrasRender';
import { normalizarCodigoBarrasAlfanumerico } from '@/app/services/inventario/inventarioBarcodeService';

/** Dibuja el código en el SVG referenciado cada vez que cambian el código o el formato. */
export function useCodigoBarrasSvg(codigo?: string, formato?: FormatoCodigoBarras | null) {
  const svgRef = useRef<SVGSVGElement>(null);
  const clean = normalizarCodigoBarrasAlfanumerico(String(codigo || ''));
  const formatoBarras = inferirFormatoCodigoBarras(clean, formato);

  useEffect(() => {
    if (!svgRef.current || !clean || !formatoBarras) return;
    svgRef.current.innerHTML = '';
    try {
      renderCodigoBarrasEnSvg(svgRef.current, clean, formatoBarras);
    } catch {
      svgRef.current.innerHTML = '';
    }
  }, [clean, formatoBarras]);

  return { svgRef, clean };
}
