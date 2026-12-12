/** @module Acciones de impresión de códigos de barras: validan, avisan y abren la ventana de impresión. */
import { toast } from 'react-toastify';
import { documentoEtiquetas, documentoEtiquetaSku } from '@/app/services/inventario/codigoBarrasDocumentos';
import { inferirFormatoCodigoBarras } from '@/app/services/inventario/codigoBarrasRender';
import { normalizarCodigoBarrasAlfanumerico } from '@/app/services/inventario/inventarioBarcodeService';
import type { BackendProducto } from '@/app/services/productosService';

/** Abre la ventana, escribe el documento y la cierra para que dispare la impresión. */
const abrirVentanaImpresion = (tamano: string, documento: () => string): void => {
  const printWindow = window.open('', '_blank', tamano);
  if (!printWindow) {
    toast.error('No se pudo abrir la ventana de impresion.');
    return;
  }
  printWindow.document.write(documento());
  printWindow.document.close();
};

export const imprimirMultiplesCodigosBarras = (productos: BackendProducto[]): void => {
  const validos = productos.filter((p) => normalizarCodigoBarrasAlfanumerico(String(p.codigoBarras || '')));
  if (validos.length === 0) {
    toast.error('Ninguno de los SKU seleccionados tiene codigo de barras.');
    return;
  }
  const html = documentoEtiquetas(validos);
  abrirVentanaImpresion('width=860,height=620', () => html);
};

export const imprimirCodigoBarrasSku = (producto: BackendProducto | null): void => {
  const codigo = normalizarCodigoBarrasAlfanumerico(String(producto?.codigoBarras || ''));
  if (!producto || !codigo) {
    toast.error('Este SKU no tiene codigo de barras para imprimir.');
    return;
  }
  const formato = inferirFormatoCodigoBarras(codigo, producto.formatoCodigoBarras);
  if (!formato) {
    toast.error('El codigo de barras no es escaneable.');
    return;
  }
  const html = documentoEtiquetaSku(producto, codigo, formato);
  abrirVentanaImpresion('width=420,height=320', () => html);
};
