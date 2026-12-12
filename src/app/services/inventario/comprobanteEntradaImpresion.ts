// Armado e impresión del comprobante de entrada (HTML imprimible). Sin React: la ventana la abre `lib/print`.
import { subtotalRecepcionItem } from '@/app/services/inventario/desgloseCompra';
import type { InventarioOrdenCompra, RecepcionOrdenCompraResponse } from '@/app/services/inventarioService';
import type { DocumentoSoporte } from '@/app/types/inventarioProductosPresentacion';
import {
  escapePrintHtml,
  openPrintDocument,
  resolveCorporateNameFromSession,
  type PrintDocumentFooterConfig,
} from '@/lib/print/printDocument';

/** Valor en pesos colombianos sin decimales. */
export const moneyCo = (n: number): string =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

/** Fecha y hora legibles en es-CO; '—' si no hay valor o no es una fecha. */
export const formatDateTimeCo = (value?: string): string => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
};

/** Nombre del producto de la línea recibida, buscado por SKU en la orden de compra. */
export const nombreProductoRecepcion = (sku: string, ordenItems: InventarioOrdenCompra['items'] | undefined): string =>
  ordenItems?.find((item) => String(item.sku || '').toUpperCase() === String(sku || '').toUpperCase())?.nombreProducto
  || 'Producto sin nombre';

/**
 * Abre el documento imprimible del comprobante de entrada.
 * @param p Datos de la recepción, textos ya resueltos y `alBloquear` para avisar si el navegador bloquea la ventana.
 */
export function imprimirComprobanteEntrada({
  dataUi,
  orden,
  documentoSoporte,
  nombreCorporativo,
  printFooter,
  comprobanteContable,
  estadoComprobante,
  total,
  alBloquear,
}: {
  dataUi: RecepcionOrdenCompraResponse;
  orden: InventarioOrdenCompra;
  documentoSoporte: DocumentoSoporte | null;
  nombreCorporativo?: string;
  printFooter?: PrintDocumentFooterConfig | null;
  comprobanteContable: RecepcionOrdenCompraResponse['comprobanteContable'];
  estadoComprobante: string;
  total: number;
  alBloquear: () => void;
}): void {
  const reporteKardex = dataUi.reporteKardex ?? [];
  const corporativo = String(nombreCorporativo || resolveCorporateNameFromSession() || 'Mabs by Gabs').trim();
  const documentoTexto = `${documentoSoporte?.tipo?.trim() || ''}${documentoSoporte?.numero?.trim() ? ` · ${documentoSoporte.numero}` : ''}`.trim();
  const contableTexto = comprobanteContable?.numero
    ? `${comprobanteContable.tipo || 'COMPROBANTE_ENTRADA'} · ${comprobanteContable.numero}`
    : '';
  const impresoEn = formatDateTimeCo(new Date().toISOString());

  const footer: PrintDocumentFooterConfig = printFooter ?? {
    row: {
      left: orden.proveedor?.nombre ? `Proveedor: ${orden.proveedor.nombre}` : '',
      center: corporativo,
      right: impresoEn,
    },
    lines: [
      `Recepción ${dataUi.recepcion.numeroRecepcion} · OC ${orden.numeroOrden} · ${estadoComprobante}`,
      documentoTexto || undefined,
      contableTexto ? `Comprobante contable: ${contableTexto}` : undefined,
      orden.proveedor?.nit ? `NIT proveedor ${orden.proveedor.nit}` : undefined,
    ].filter(Boolean) as string[],
  };

  const rows = dataUi.recepcion.items.map((it) => {
    const subtotal = subtotalRecepcionItem(it, orden?.items);
    return `
      <tr>
        <td>${escapePrintHtml(it.sku)}</td>
        <td>${escapePrintHtml(it.bodega)}</td>
        <td class="num">${escapePrintHtml(Number(it.cantidadRecibida ?? 0))}</td>
        <td class="num">${escapePrintHtml(moneyCo(Number(it.costoUnitario ?? 0)))}</td>
        <td class="num strong">${escapePrintHtml(moneyCo(subtotal))}</td>
      </tr>
    `;
  }).join('');

  const kardexRows = reporteKardex.map((linea) => {
    const ant = Number(linea.movimiento?.saldoBodega?.cantidadAnterior ?? 0);
    const post = Number(linea.movimiento?.saldoBodega?.cantidadPosterior ?? linea.saldo?.cantidadDisponible ?? 0);
    const doc = linea.movimiento?.documentoRelacionado;
    return `
      <tr>
        <td>${escapePrintHtml(linea.sku)}</td>
        <td>${escapePrintHtml(linea.bodega)}</td>
        <td class="num">${escapePrintHtml(Number(linea.movimiento?.cantidad ?? 0))}</td>
        <td class="num">${escapePrintHtml(ant)}</td>
        <td class="num strong">${escapePrintHtml(post)}</td>
        <td class="num strong">${escapePrintHtml(Number(linea.saldo?.cantidadDisponible ?? 0))}</td>
        <td class="num">${escapePrintHtml(moneyCo(Number(linea.saldo?.costoPromedioUnitario ?? linea.movimiento?.costoUnitario ?? 0)))}</td>
        <td class="mono">${escapePrintHtml(doc?.tipo && doc?.numero ? `${doc.tipo} · ${doc.numero}` : '—')}</td>
      </tr>
    `;
  }).join('');

  const kardexSection = reporteKardex.length
    ? `
      <h2 style="margin:18px 0 8px;font-size:14px;">Registro en kardex (inventarioMovimiento / inventarioSaldo)</h2>
      <table>
        <thead><tr><th>SKU</th><th>Bodega</th><th class="num">Cant. entrada</th><th class="num">Stock ant.</th><th class="num">Stock post.</th><th class="num">Saldo actual</th><th class="num">Costo prom.</th><th>Documento</th></tr></thead>
        <tbody>${kardexRows}</tbody>
      </table>
    `
    : '';

  const bodyHtml = `
    <main class="card">
      <h1>Comprobante de entrada</h1>
      <section class="grid">
        <div><div class="label">Recepción</div><div class="value mono">${escapePrintHtml(dataUi.recepcion.numeroRecepcion)}</div></div>
        <div><div class="label">Orden compra</div><div class="value mono">${escapePrintHtml(orden.numeroOrden)}</div></div>
        <div><div class="label">Estado OC</div><div class="value">${escapePrintHtml(orden.estado)}</div></div>
        <div><div class="label">Estado comprobante</div><div class="value">${escapePrintHtml(estadoComprobante)}</div></div>
        <div><div class="label">Documento soporte</div><div>${escapePrintHtml(documentoTexto || 'Sin documento')}</div></div>
        <div><div class="label">Comprobante contable</div><div class="mono">${escapePrintHtml(contableTexto || 'Pendiente al confirmar')}</div></div>
        <div><div class="label">Creado</div><div>${escapePrintHtml(formatDateTimeCo(dataUi.recepcion.createdAt))}</div></div>
        <div><div class="label">Proveedor</div><div>${escapePrintHtml(orden.proveedor?.nombre)}</div><div class="label">NIT ${escapePrintHtml(orden.proveedor?.nit)}</div></div>
      </section>
      <div class="total">Total: ${escapePrintHtml(moneyCo(total))}</div>
      <table>
        <thead><tr><th>SKU</th><th>Bodega</th><th class="num">Cant. recibida</th><th class="num">Costo unit.</th><th class="num">Subtotal</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      ${kardexSection}
    </main>
  `;

  const ok = openPrintDocument({
    title: `${corporativo} - ${dataUi.recepcion.numeroRecepcion}`,
    bodyHtml,
    footer,
    extraStyles: `
      h1 { margin: 0 0 14px; font-size: 18px; }
      .card { border: 1px solid #d1d5db; border-radius: 8px; padding: 16px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin-bottom: 14px; }
      .label { color: #6b7280; font-size: 11px; margin-bottom: 3px; }
      .value { font-weight: 700; }
      .mono { font-family: Consolas, monospace; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 6px; text-align: left; }
      th { font-size: 11px; color: #374151; }
      .num { text-align: right; font-variant-numeric: tabular-nums; }
      .strong { font-weight: 700; }
      .total { text-align: right; margin: 12px 0 0; font-size: 13px; font-weight: 700; }
    `,
    onBlocked: () => alBloquear(),
  });

  if (!ok) alBloquear();
}
