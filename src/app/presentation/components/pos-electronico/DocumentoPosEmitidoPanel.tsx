/**
 * Resultado de la emisión del tiquete POS: número, CUDE, total, cambio y estado de la DIAN. Solo presentación.
 * EN: Issued POS document panel (presentation only).
 */
import { Button } from '@/components/ui/button';
import { BannerInfo } from '@/app/presentation/components/compras/CompraUi';
import { etiquetaEstadoPos } from '@/app/utils/documentoPos';
import type { DocumentoPosEmitido } from '@/app/types/documentoPos';

const cop = (n: number): string => `$ ${n.toLocaleString('es-CO')}`;
const TONO: Record<string, 'success' | 'info' | 'warning'> = { ACEPTADO: 'success', ENVIADO: 'info', PENDIENTE: 'info', RECHAZADO: 'warning', FALLIDO: 'warning' };

export default function DocumentoPosEmitidoPanel({ documento, aviso, onNueva }: { documento: DocumentoPosEmitido; aviso: string | null; onNueva: () => void }): React.ReactElement {
  return (
    <div className="space-y-3 rounded-md border border-border p-4 text-sm">
      <BannerInfo tipo={TONO[documento.estado] ?? 'info'} mensaje={`Tiquete POS ${documento.numero}: ${etiquetaEstadoPos(documento.estado)}.`} />
      {aviso ? <BannerInfo tipo="warning" mensaje={aviso} /> : null}
      {documento.mensaje ? <p className="text-xs text-muted-foreground">DIAN: {documento.mensaje}</p> : null}
      <p className="break-all text-xs text-muted-foreground">CUDE: {documento.cude}</p>
      <div className="flex flex-wrap gap-4">
        <span>Cliente: {documento.comprador?.nombre ?? 'Consumidor Final'}</span>
        <span className="font-semibold">Total {cop(documento.totales.total)}</span>
        <span>Recibido {cop(documento.recibido)}</span>
        <span className="font-semibold">Cambio {cop(documento.cambio)}</span>
      </div>
      <div className="flex justify-end"><Button type="button" onClick={onNueva}>Nueva venta</Button></div>
    </div>
  );
}
