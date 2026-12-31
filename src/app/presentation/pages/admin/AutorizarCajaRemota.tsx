/**
 * Página «Autorizar caja» que abre el supervisor desde el link que le envió la cajera: muestra caja, cajera, operación
 * y monto, y aprueba con su PIN personal o rechaza con motivo. Usa la sesión del supervisor (no la de la cajera).
 * Debe registrarse con el path `RUTA_AUTORIZACION_REMOTA` y el componente `AutorizarCajaRemota`.
 * EN: Supervisor page to approve or reject a remote register authorization.
 */
import { Loader2, ShieldCheck, ShieldX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useAutorizarCajaRemota } from '@/app/hooks/pos/useAutorizarCajaRemota';

const ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente', APROBADA: 'Aprobada', RECHAZADA: 'Rechazada', CANCELADA: 'Cancelada por la cajera', VENCIDA: 'Vencida',
};
const fechaHora = (v: string | null) => (v ? new Date(v).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : '');

export default function AutorizarCajaRemota(): React.ReactElement {
  const a = useAutorizarCajaRemota();
  if (a.cargando) return <Precarga mensaje="Cargando la solicitud" />;
  const d = a.detalle;
  return (
    <div className="mx-auto max-w-lg p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" /> Autorizar caja</CardTitle>
          <CardDescription>Una cajera pidió tu autorización. Revisa los datos y confirma con tu PIN de supervisor.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {!a.tokenValido ? <p className="text-destructive">El link está incompleto o no es válido. Pide a la cajera que lo vuelva a enviar.</p> : null}
          {a.error ? <p className="text-destructive">{a.error}</p> : null}
          {d ? (
            <>
              <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">Estado</dt><dd><Badge variant={a.pendiente ? 'default' : 'secondary'}>{ESTADO[d.estado] ?? d.estado}</Badge></dd>
                <dt className="text-muted-foreground">Operación</dt><dd className="font-medium">{d.operacionEtiqueta}</dd>
                {d.monto ? (<><dt className="text-muted-foreground">Monto</dt><dd>$ {d.monto.toLocaleString('es-CO')}</dd></>) : null}
                <dt className="text-muted-foreground">Caja</dt><dd>{d.caja.codigo} — {d.caja.nombre}{d.caja.sucursalCodigo ? ` (${d.caja.sucursalCodigo})` : ''}</dd>
                <dt className="text-muted-foreground">Cajera</dt><dd>{d.cajera}</dd>
                {d.politica ? (<><dt className="text-muted-foreground">Política</dt><dd>{d.politica}</dd></>) : null}
                <dt className="text-muted-foreground">Solicitada</dt><dd>{fechaHora(d.solicitadaEn)}</dd>
                <dt className="text-muted-foreground">Vence</dt><dd>{fechaHora(d.venceEn)}</dd>
              </dl>
              {a.pendiente && !d.tengoPin ? (
                <p className="rounded-md border border-amber-500/40 p-2">Aún no tienes PIN de supervisor. Créalo en Parametrización de cajas → «PIN de supervisores» y vuelve a abrir este link. También puedes rechazar la solicitud.</p>
              ) : null}
              {a.pendiente ? (
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void a.aprobar(); }}>
                  <fieldset className="space-y-3" disabled={a.enviando !== null}>
                    {d.tengoPin ? (
                      <div className="space-y-1">
                        <Label htmlFor="remota-pin">Tu PIN de supervisor</Label>
                        <Input id="remota-pin" type="password" inputMode="numeric" autoComplete="off" autoFocus maxLength={8} value={a.pin} onChange={(e) => a.cambiarPin(e.target.value)} />
                      </div>
                    ) : null}
                    <div className="space-y-1">
                      <Label htmlFor="remota-motivo">Motivo (solo si rechazas, opcional)</Label>
                      <Input id="remota-motivo" maxLength={200} value={a.motivo} onChange={(e) => a.setMotivo(e.target.value)} />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => void a.rechazar()}>
                        {a.enviando === 'RECHAZAR' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldX className="mr-2 h-4 w-4" />} Rechazar
                      </Button>
                      {d.tengoPin ? (
                        <Button type="submit" disabled={!a.pinValido}>
                          {a.enviando === 'APROBAR' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />} Autorizar
                        </Button>
                      ) : null}
                    </div>
                  </fieldset>
                </form>
              ) : <p className="text-muted-foreground">Esta solicitud ya no está pendiente: no hay nada más que hacer aquí.</p>}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
