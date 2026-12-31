/**
 * Autorización de supervisor en el POS (apertura, cierre o venta). Si el supervisor está presente elige su nombre y
 * digita su PIN personal; si no, la cajera pide un link de un solo uso para que lo apruebe desde su sesión y el POS
 * continúa solo al recibir el aviso. Solo presentación.
 * EN: POS supervisor dialog: in-person PIN or remote link (presentation only).
 */
import { Copy, Link2, Loader2, MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { AutorizacionSupervisorPos } from '@/app/hooks/pos/useAutorizacionSupervisorPos';

const hora = (valor: string) => (valor ? new Date(valor).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '');
const ESTADOS: Record<string, string> = {
  RECHAZADA: 'El supervisor rechazó la autorización.',
  CANCELADA: 'La solicitud se canceló.',
  VENCIDA: 'El link venció sin respuesta. Puedes pedir otro.',
};

export default function SupervisorPinPosDialog({ s: control, ocupado }: { s: AutorizacionSupervisorPos; ocupado: boolean }): React.ReactElement | null {
  const s = control.solicitud;
  if (!s) return null;
  const listo = Boolean(control.autorizacion());
  const remota = control.remota;
  const copiar = () => {
    if (!remota?.link) return;
    void navigator.clipboard.writeText(remota.link).then(() => toast.success('Link copiado.'), () => toast.error('No se pudo copiar: selecciónalo y cópialo.'));
  };
  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) control.cerrar(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" /> Autorización de supervisor</DialogTitle>
          <DialogDescription>{s.mensaje}</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); control.confirmar(); }}>
          <div className="space-y-1">
            <Label htmlFor="pos-supervisor">Supervisor que autoriza</Label>
            {s.cargandoSupervisores ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando supervisores…</p> : null}
            {s.errorSupervisores ? <p className="text-sm text-destructive">No se pudo cargar quién autoriza: {s.errorSupervisores}</p> : null}
            {!s.cargandoSupervisores && !s.errorSupervisores && s.supervisores.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nadie con los roles de «Roles que pueden autorizar» de la política puede autorizar en esta caja.</p>
            ) : null}
            {s.supervisores.length ? (
              <select id="pos-supervisor" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={s.supervisorId}
                disabled={ocupado} onChange={(e) => control.elegirSupervisor(e.target.value)}>
                <option value="">Elige un supervisor</option>
                {s.supervisores.map((x) => (
                  <option key={x.id} value={x.id} disabled={!x.tienePin}>{x.nombre}{x.tienePin ? '' : ' (sin PIN)'}</option>
                ))}
              </select>
            ) : null}
          </div>
          <div className="space-y-1">
            <Label htmlFor="pos-pin-supervisor">PIN del supervisor</Label>
            <Input id="pos-pin-supervisor" type="password" inputMode="numeric" autoComplete="off" autoFocus maxLength={8}
              value={s.pin} disabled={ocupado} onChange={(e) => control.cambiarPin(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={ocupado} onClick={control.cerrar}>Cancelar</Button>
            <Button type="submit" disabled={ocupado || !listo}>
              {ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Autorizar
            </Button>
          </DialogFooter>
        </form>
        <div className="space-y-2 rounded-md border p-3">
          <p className="text-sm font-medium">¿El supervisor no está?</p>
          {!remota || (remota.estado !== 'PENDIENTE' && !remota.enviando) ? (
            <>
              {remota && ESTADOS[remota.estado] ? (
                <p className="text-sm text-destructive">{ESTADOS[remota.estado]}{remota.motivoRechazo ? ` Motivo: ${remota.motivoRechazo}` : ''}</p>
              ) : null}
              <Button type="button" variant="outline" className="w-full" disabled={ocupado} onClick={() => void control.solicitarRemota()}>
                <Link2 className="mr-2 h-4 w-4" />Solicitar autorización remota
              </Button>
            </>
          ) : remota.enviando ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Creando el link…</p>
          ) : (
            <>
              {remota.error ? <p className="text-sm text-destructive">{remota.error}</p> : null}
              {remota.link ? (
                <>
                  <p className="text-xs text-muted-foreground">
                    Envía este link al supervisor. Debe abrirlo con su sesión y aprobar con su PIN. Vale una sola vez, hasta las {hora(remota.venceEn)}.
                    Esta pantalla continúa sola cuando lo apruebe.
                  </p>
                  <Input readOnly value={remota.link} onFocus={(e) => e.currentTarget.select()} />
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={copiar}><Copy className="mr-2 h-4 w-4" />Copiar</Button>
                    <Button type="button" size="sm" variant="outline" asChild>
                      <a href={`https://wa.me/?text=${encodeURIComponent(`Autorización de caja pendiente: ${remota.link}`)}`} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="mr-2 h-4 w-4" />WhatsApp
                      </a>
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => void control.verificarRemota()}><RefreshCw className="mr-2 h-4 w-4" />Verificar</Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => void control.cancelarRemota()}>Cancelar link</Button>
                  </div>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" /> Esperando al supervisor…</p>
                </>
              ) : null}
            </>
          )}
          {remota && !remota.link && remota.error && !remota.enviando ? <p className="text-sm text-destructive">{remota.error}</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
