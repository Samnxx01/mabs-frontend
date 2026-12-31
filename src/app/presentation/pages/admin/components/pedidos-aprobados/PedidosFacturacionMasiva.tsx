import { useState } from 'react';
import { Loader2, ReceiptText, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { FacturacionMasivaEstado } from '../../hooks/useFacturacionMasiva';

/** Barra de acciones por lote; solo pinta con el estado de `useFacturacionMasiva`. */
export function PedidosFacturacionMasiva({ seleccionados, porConstruir, porTransmitir, progreso, resultado, ejecutar, detener, cerrarResultado }: FacturacionMasivaEstado) {
  const [confirmando, setConfirmando] = useState(false);
  if (!seleccionados.size && !progreso && !resultado) return null;
  return (
    <div className="mb-3 space-y-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-card-foreground">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto font-medium" role="status">
          {progreso
            ? `${progreso.accion === 'construir' ? 'Construyendo' : 'Transmitiendo'} ${progreso.procesados} de ${progreso.total}…`
            : `${seleccionados.size} pedido(s) seleccionado(s)`}
        </span>
        {progreso ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <Button type="button" variant="outline" size="sm" onClick={detener}>Detener</Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" size="sm" disabled={!porConstruir} onClick={() => void ejecutar('construir')}>
              <ReceiptText className="mr-1 h-4 w-4" />Construir facturas electrónicas ({porConstruir})
            </Button>
            <Button type="button" size="sm" disabled={!porTransmitir} onClick={() => setConfirmando(true)}>
              <Send className="mr-1 h-4 w-4" />Transmitir a la DIAN ({porTransmitir})
            </Button>
          </>
        )}
      </div>

      {resultado ? (
        <div className="space-y-1 rounded-md border px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <p>
              {resultado.accion === 'construir' ? 'Construidas' : 'Envíos solicitados'}: {resultado.exitosos}
              {' · '}Ya atendidas: {resultado.omitidos}
              {' · '}Con error: {resultado.fallidos.length}
              {resultado.sinProcesar ? ` · Sin procesar: ${resultado.sinProcesar}` : ''}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={cerrarResultado}>Cerrar</Button>
          </div>
          {resultado.fallidos.length ? (
            <ul role="alert" className="max-h-40 space-y-1 overflow-y-auto text-xs text-destructive">
              {resultado.fallidos.map((fallo) => <li key={fallo.id}><strong>{fallo.numero}:</strong> {fallo.motivo}</li>)}
            </ul>
          ) : null}
          {resultado.accion === 'transmitir' && resultado.exitosos ? (
            <p className="text-xs text-muted-foreground">La respuesta de la DIAN llega después; revise el estado de cada factura en la tabla.</p>
          ) : null}
        </div>
      ) : null}

      <Dialog open={confirmando} onOpenChange={setConfirmando}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Transmitir {porTransmitir} factura(s) a la DIAN</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            En producción son documentos reales y el envío no se puede deshacer. Las facturas ya enviadas, aceptadas o en envío se omiten.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmando(false)}>Cancelar</Button>
            <Button type="button" onClick={() => { setConfirmando(false); void ejecutar('transmitir'); }}>Transmitir</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
