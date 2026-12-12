/** @module Documentos HTML de las etiquetas de código de barras que se envían a la ventana de impresión. */
import { normalizarCodigoBarrasAlfanumerico } from '@/app/services/inventario/inventarioBarcodeService';
import {
  crearSvgCodigoBarras,
  inferirFormatoCodigoBarras,
  type FormatoCodigoBarras,
} from '@/app/services/inventario/codigoBarrasRender';
import type { BackendProducto } from '@/app/services/productosService';

/** Nombre y SKU vienen de datos editables: se escapan antes de armar el HTML de la ventana de impresión. */
const escaparHtml = (valor: string): string => valor
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/** Hoja con una etiqueta por producto (tres columnas). */
export const documentoEtiquetas = (validos: BackendProducto[]): string => {
  const labelsHtml = validos.map((producto) => {
    const codigo = normalizarCodigoBarrasAlfanumerico(String(producto.codigoBarras || ''));
    const formato = inferirFormatoCodigoBarras(codigo, producto.formatoCodigoBarras);
    const svgHtml = formato ? crearSvgCodigoBarras(codigo, formato) : '';
    const nombre = escaparHtml(String(producto.nombre || '').trim());
    const sku = escaparHtml(String(producto.sku || '').trim());
    return `
      <div class="label">
        ${sku ? `<div class="sku">${sku}</div>` : ''}
        <div class="name">${nombre}</div>
        ${svgHtml || `<p style="font-size:10px;color:#999">Sin codigo</p>`}
      </div>`;
  }).join('');
  return `
    <!doctype html>
    <html>
      <head>
        <title>Etiquetas de codigos de barras</title>
        <style>
          body { margin: 12px; font-family: Arial, sans-serif; color: #111827; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
          .label { border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; text-align: center; page-break-inside: avoid; }
          .sku { font-size: 10px; font-weight: 600; color: #6b7280; margin-bottom: 2px; }
          .name { font-size: 11px; font-weight: 700; margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          svg { max-width: 100%; height: 80px; }
          @media print {
            body { margin: 0; }
            .grid { grid-template-columns: repeat(3, 1fr); gap: 8px; }
            .label { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="grid">${labelsHtml}</div>
        <script>
          window.onload = function () { window.focus(); window.print(); };
        </script>
      </body>
    </html>
  `;
};

/** Etiqueta única de un SKU con su código ya validado. */
export const documentoEtiquetaSku = (producto: BackendProducto, codigo: string, formato: FormatoCodigoBarras): string => {
  const svgHtml = crearSvgCodigoBarras(codigo, formato);
  const nombre = escaparHtml(String(producto.nombre || '').trim());
  const sku = escaparHtml(String(producto.sku || '').trim());
  return `
    <!doctype html>
    <html>
      <head>
        <title>Codigo de barras ${codigo}</title>
        <style>
          body { margin: 0; font-family: Arial, sans-serif; color: #111827; }
          .label { width: 320px; padding: 18px; text-align: center; }
          .sku { font-size: 11px; font-weight: 600; margin-bottom: 4px; }
          .name { font-size: 12px; font-weight: 700; margin-bottom: 8px; }
          svg { width: 280px; height: 110px; }
          @media print { body { margin: 0; } .label { page-break-inside: avoid; } }
        </style>
      </head>
      <body>
        <div class="label">
          ${sku ? `<div class="sku">${sku}</div>` : ''}
          <div class="name">${nombre}</div>
          ${svgHtml}
        </div>
        <script>
          window.onload = function () {
            window.focus();
            window.print();
          };
        </script>
      </body>
    </html>
  `;
};
