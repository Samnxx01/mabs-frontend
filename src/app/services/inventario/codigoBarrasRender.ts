/** @module Formato y dibujo SVG de códigos de barras de inventario. */
import JsBarcode from 'jsbarcode';
import { normalizarCodigoBarrasAlfanumerico } from '@/app/services/inventario/inventarioBarcodeService';

export type FormatoCodigoBarras = 'EAN13' | 'CODE128';


export const inferirFormatoCodigoBarras = (
  codigo: string,
  formatoApi?: FormatoCodigoBarras | null,
): FormatoCodigoBarras | null => {
  if (formatoApi === 'EAN13' || formatoApi === 'CODE128') return formatoApi;
  const clean = normalizarCodigoBarrasAlfanumerico(codigo);
  if (!clean) return null;
  if (/^\d{13}$/.test(clean)) return 'EAN13';
  return 'CODE128';
};

const OPCIONES_BARRAS = {
  width: 1.6,
  height: 48,
  displayValue: true,
  fontSize: 11,
  margin: 6,
  background: '#ffffff',
  lineColor: '#111827',
};

export const renderCodigoBarrasEnSvg = (
  svg: SVGSVGElement,
  codigo: string,
  formato?: FormatoCodigoBarras | null,
): void => {
  const clean = normalizarCodigoBarrasAlfanumerico(codigo);
  if (!clean) return;
  const formatoBarras = inferirFormatoCodigoBarras(clean, formato);
  if (!formatoBarras) return;
  JsBarcode(svg, clean, {
    ...OPCIONES_BARRAS,
    format: formatoBarras,
  });
};

export const crearSvgCodigoBarras = (
  codigo: string,
  formato?: FormatoCodigoBarras | null,
): string => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  renderCodigoBarrasEnSvg(svg, codigo, formato);
  return svg.outerHTML;
};
