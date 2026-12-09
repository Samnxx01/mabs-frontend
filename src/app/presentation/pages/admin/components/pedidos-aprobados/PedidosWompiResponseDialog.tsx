import { toast } from 'react-toastify';
import { AlertTriangle, CheckCircle2, Clock, Copy, Info, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { TonoWompi } from '../../hooks/wompiRespuestaResumen';
import type { useWompiResponseAuditoria } from '../../hooks/useWompiResponseAuditoria';

type Props = Pick<ReturnType<typeof useWompiResponseAuditoria>, 'abierto' | 'cargando' | 'error' | 'detalle' | 'json' | 'resumen' | 'cerrar'>;

const ESTILO_TONO: Record<TonoWompi, { caja: string; icono: React.ReactElement }> = {
  ok: { caja: 'border-emerald-500/40 bg-emerald-500/10', icono: <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" /> },
  error: { caja: 'border-destructive/40 bg-destructive/10', icono: <XCircle className="h-6 w-6 shrink-0 text-destructive" /> },
  aviso: { caja: 'border-amber-500/40 bg-amber-500/10', icono: <Clock className="h-6 w-6 shrink-0 text-amber-600" /> },
  neutro: { caja: 'border-border bg-muted/40', icono: <Info className="h-6 w-6 shrink-0 text-muted-foreground" /> },
};

const copiar = (texto: string, mensaje: string): void => {
  void navigator.clipboard.writeText(texto)
    .then(() => toast.success(mensaje))
    .catch(() => toast.error('No se pudo copiar'));
};

/**
 * Visor de la respuesta de Wompi de una auditoría de pago. Muestra primero un resumen en lenguaje claro (estado, motivo y
 * datos principales) y deja el JSON completo plegado para quien necesite el detalle técnico. Solo pinta el estado que
 * entrega `useWompiResponseAuditoria`.
 */
export function PedidosWompiResponseDialog({ abierto, cargando, error, detalle, json, resumen, cerrar }: Props) {
  const datos = resumen ? [...resumen.datos] : [];
  // La referencia y la transacción de la auditoría completan lo que la respuesta cruda no trae.
  if (resumen && detalle?.referenciaPersonalizada && !datos.some((d) => d.etiqueta === 'Referencia')) datos.unshift({ etiqueta: 'Referencia', valor: detalle.referenciaPersonalizada, mono: true });
  if (resumen && detalle?.transactionId && !datos.some((d) => d.etiqueta === 'Transacción')) datos.splice(1, 0, { etiqueta: 'Transacción', valor: detalle.transactionId, mono: true });

  return (
    <Dialog open={abierto} onOpenChange={(valor) => { if (!valor) cerrar(); }}>
      <DialogContent className="flex max-h-[88vh] w-[calc(100vw-1rem)] max-w-2xl flex-col overflow-hidden bg-card p-4 text-card-foreground sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle>Respuesta de Wompi</DialogTitle>
          <DialogDescription>Resultado del pago tal como lo informó la pasarela.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-auto">
          {cargando && <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin" />}
          {!cargando && error && <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {!cargando && !error && detalle && !resumen && <p className="text-sm text-muted-foreground">Esta auditoría no guardó respuesta de Wompi.</p>}

          {!cargando && resumen && (
            <>
              <div className={`flex items-start gap-3 rounded-lg border p-4 ${ESTILO_TONO[resumen.tono].caja}`}>
                {ESTILO_TONO[resumen.tono].icono}
                <div>
                  <p className="text-lg font-semibold leading-tight">{resumen.titulo}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{resumen.descripcion}</p>
                </div>
              </div>

              {resumen.motivo && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div><p className="font-medium">Motivo informado por Wompi</p><p className="text-muted-foreground">{resumen.motivo}</p></div>
                </div>
              )}

              {datos.length > 0 && (
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                  {datos.map((dato) => (
                    <div key={dato.etiqueta} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{dato.etiqueta}</dt>
                      <dd className="flex items-center gap-1 text-sm">
                        <span className={dato.mono ? 'break-all font-mono text-xs' : 'break-words'}>{dato.valor}</span>
                        {dato.mono && (
                          <Button type="button" variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label={`Copiar ${dato.etiqueta.toLowerCase()}`} title={`Copiar ${dato.etiqueta.toLowerCase()}`} onClick={() => copiar(dato.valor, `${dato.etiqueta} copiada`)}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <details className="rounded-md border border-border">
                <summary className="cursor-pointer select-none p-3 text-sm font-medium">Ver respuesta técnica (JSON)</summary>
                <div className="space-y-2 border-t border-border p-3">
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded bg-muted/40 p-3 font-mono text-xs">{json}</pre>
                  <div className="flex justify-end">
                    <Button type="button" variant="outline" size="sm" onClick={() => copiar(json, 'Respuesta copiada')}><Copy className="mr-2 h-4 w-4" />Copiar JSON</Button>
                  </div>
                </div>
              </details>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
