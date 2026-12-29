/**
 * Resultado de la emisión del documento soporte: número, CUDS, totales del servidor y respuesta de la DIAN. Solo
 * presentación.
 * EN: Issued support document result (presentation only).
 */
import { Button } from '@/components/ui/button';
import { BannerInfo } from '@/app/presentation/components/compras/CompraUi';
import { etiquetaEstadoSoporte } from '@/app/utils/documentoSoporte';
import type { DocumentoSoporteEmitido } from '@/app/types/documentoSoporte';

const pesos = (valor: number): string => `$ ${valor.toLocaleString('es-CO')}`;
const TIPO_AVISO = { ACEPTADO: 'success', RECHAZADO: 'warning', FALLIDO: 'warning', ENVIADO: 'info', PENDIENTE: 'info' } as const;

export default function DocumentoSoporteEmitidoPanel({ documento, aviso, onNuevo }: { documento: DocumentoSoporteEmitido; aviso?: string | null; onNuevo: () => void }): React.ReactElement {
  return (
    <div className="space-y-3 rounded-md border border-border p-4 text-sm">
      <h2 className="text-lg font-semibold">Documento soporte {documento.numero} generado</h2>
      <BannerInfo tipo="warning" mensaje={aviso} />
      <p className="break-all"><strong>CUDS:</strong> <span className="font-mono text-xs">{documento.cuds || '—'}</span></p>
      <p>Vendedor: {documento.vendedor.nombre} · {documento.vendedor.nit}</p>
      <p>Subtotal: {pesos(documento.totales.subtotal)} · IVA: {pesos(documento.totales.iva)} · Retenciones: {pesos(documento.totales.retenciones)} · <strong>Total: {pesos(documento.totales.total)}</strong></p>
      <BannerInfo tipo={TIPO_AVISO[documento.estado]} mensaje={`${etiquetaEstadoSoporte(documento.estado)}${documento.mensaje ? `: ${documento.mensaje}` : ''}`} />
      <div className="flex justify-end">
        <Button type="button" variant="secondary" onClick={onNuevo}>Nuevo documento</Button>
      </div>
    </div>
  );
}
