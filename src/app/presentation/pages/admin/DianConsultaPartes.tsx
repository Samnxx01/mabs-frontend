import { Search, Send, CheckCircle2, XCircle, RefreshCw, X, Camera, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type DianTrazabilidadEvento, type DianTrazabilidadTipoEvento } from '@/app/services/dianService';
import { useQrScannerModal } from './hooks/useQrScannerModal';
import { QrScannerModalProps } from './hooks/qrScannerModalTipos';
import { RespuestaJson } from './components/dian-consulta/RespuestaJson';
import { BotonAyudaDian, ReglasDianConAyuda } from '@/app/presentation/components/dian/AyudaDian';
import { ayudaEventoDian, reglasDeRaw } from '@/app/utils/ayudaDian';

/** Tipos, utilidades y piezas auxiliares de DianConsulta, separados del componente. */

/** Tipos, utilidades y piezas auxiliares de DianConsulta, separados del componente. */
export const XML_EJEMPLO = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UUID schemeID="2" schemeName="CUFE-SHA384">
    PEGA_AQUI_EL_CUFE_DE_96_CARACTERES_HEX
  </cbc:UUID>
  <!-- resto del XML UBL 2.1 -->
</Invoice>`;

// ── Extrae el CUFE de un valor escaneado (URL DIAN o hex directo) ──────────────

export function QrScannerModal(props: QrScannerModalProps) {
  const {
    videoRef,
    handleClose,
    error,
    detectando,
  } = useQrScannerModal(props);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-button/70 backdrop-blur-sm">
      <div className="relative w-full max-w-sm mx-4 rounded-xl overflow-hidden bg-button shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 bg-button/80">
          <div className="flex items-center gap-2 text-button-foreground text-sm font-medium">
            <Camera className="h-4 w-4" />
            Apunta al QR de la factura
          </div>
          <button onClick={handleClose} className="text-button-foreground/70 hover:text-button-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error ? (
          <div className="p-6 text-center text-sm text-destructive space-y-2">
            <XCircle className="h-8 w-8 mx-auto text-destructive" />
            <p>{error}</p>
            <Button size="sm" variant="outline" onClick={handleClose} className="mt-2">Cerrar</Button>
          </div>
        ) : (
          <div className="relative">
            <video
              ref={videoRef}
              className="w-full aspect-square object-cover"
              muted
              playsInline
            />
            {/* Marco de escaneo */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-52 h-52 relative">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-success/50 rounded-tl-md" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-success/50 rounded-tr-md" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-success/50 rounded-bl-md" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-success/50 rounded-br-md" />
                {detectando && (
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-success/50 animate-bounce" style={{ animationDuration: '1.5s' }} />
                )}
              </div>
            </div>
          </div>
        )}

        {!error && (
          <p className="text-center text-xs text-button-foreground/50 py-3">
            Detectando automáticamente...
          </p>
        )}
      </div>
    </div>
  );

}

export function EstadoBadge({ esValida }: { esValida: boolean }) {
  return esValida ? (
    <Badge className="gap-1 bg-success/10 text-success hover:bg-success/10">
      <CheckCircle2 className="h-3.5 w-3.5" /> Válida ante DIAN
    </Badge>
  ) : (
    <Badge className="gap-1 bg-destructive/10 text-destructive hover:bg-destructive/10">
      <XCircle className="h-3.5 w-3.5" /> No válida / Error
    </Badge>
  );
}

// ── Tab 1 — Consultar por CUFE ────────────────────────────────────────────────

export const TIPO_EVENTO_INFO: Record<DianTrazabilidadTipoEvento, { label: string; icon: typeof Send; className: string }> = {
  ENVIO_INICIADO: { label: 'Envío iniciado', icon: Send, className: 'bg-info/10 text-info' },
  REINTENTO: { label: 'Reintento', icon: RefreshCw, className: 'bg-warning/10 text-warning' },
  ENVIO_EXITOSO: { label: 'Envío exitoso', icon: CheckCircle2, className: 'bg-success/10 text-success' },
  ENVIO_FALLIDO: { label: 'Envío fallido', icon: XCircle, className: 'bg-destructive/10 text-destructive' },
  ACEPTADA_DIAN: { label: 'Aceptada DIAN', icon: CheckCircle2, className: 'bg-success/10 text-success' },
  RECHAZADA_DIAN: { label: 'Rechazada DIAN', icon: XCircle, className: 'bg-destructive/10 text-destructive' },
  CONSULTA_ESTADO: { label: 'Consulta estado', icon: Search, className: 'bg-muted text-foreground' },
  CONSULTA_CUFE: { label: 'Consulta CUFE', icon: Search, className: 'bg-muted text-foreground' },
};

export function EventoBadge({ tipoEvento }: { tipoEvento: DianTrazabilidadTipoEvento }) {
  const info = TIPO_EVENTO_INFO[tipoEvento] || {
    label: tipoEvento,
    icon: HelpCircle,
    className: 'bg-muted text-foreground',
  };
  const Icon = info.icon;
  return (
    <Badge className={`gap-1 whitespace-nowrap hover:${info.className} ${info.className}`}>
      <Icon className="h-3.5 w-3.5" /> {info.label}
    </Badge>
  );
}

export function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

/** Diálogo de detalle: mensaje completo + respuesta cruda de un evento (drill-down desde la tabla). */
export function EventoDetalleDialog({ evento, onClose }: { evento: DianTrazabilidadEvento | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(evento)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {evento && <EventoBadge tipoEvento={evento.tipoEvento} />}
            {evento && <BotonAyudaDian ayuda={ayudaEventoDian(evento.tipoEvento)} etiqueta="Ayuda del evento" />}
            <span className="text-sm font-normal text-muted-foreground">
              {evento && formatearFecha(evento.createdAt)}
            </span>
          </DialogTitle>
        </DialogHeader>
        {evento && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              {evento.invoiceNumber && (
                <div><span className="text-muted-foreground">Factura: </span>{evento.invoiceNumber}</div>
              )}
              {evento.cufe && (
                <div className="truncate col-span-2"><span className="text-muted-foreground">CUFE: </span><span className="font-mono">{evento.cufe}</span></div>
              )}
              {evento.estadoAnterior && (
                <div><span className="text-muted-foreground">Estado anterior: </span>{evento.estadoAnterior}</div>
              )}
              {evento.estadoNuevo && (
                <div><span className="text-muted-foreground">Estado nuevo: </span>{evento.estadoNuevo}</div>
              )}
              <div><span className="text-muted-foreground">Origen: </span>{evento.origen}</div>
              {evento.zipKey && (
                <div className="truncate col-span-2"><span className="text-muted-foreground">ZipKey: </span><span className="font-mono">{evento.zipKey}</span></div>
              )}
            </div>
            {evento.mensaje && (
              <div className="rounded-md bg-warning/10 border border-warning/20 px-3 py-2 text-xs text-warning">
                {evento.mensaje}
              </div>
            )}
            {(reglasDeRaw(evento.rawResponse) || evento.mensaje) ? (
              <ReglasDianConAyuda fuente={reglasDeRaw(evento.rawResponse) ?? evento.mensaje} />
            ) : null}
            {evento.rawResponse != null && (
              <RespuestaJson data={evento.rawResponse} label="Respuesta cruda DIAN" />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export type ModoBusquedaTrazabilidad = 'factura' | 'cufe' | 'tenant';
