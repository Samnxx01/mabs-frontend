/**
 * Indicador «Envío a la DIAN: Manual/Automático» de la caja del turno y diálogo para cambiarlo con el PIN de un
 * supervisor. Solo presentación: el estado y la llamada viven en `useEnvioDianCajaPos`.
 * EN: DIAN sending mode badge and change dialog (presentation only).
 */
import { Loader2, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { EnvioDianCajaPos as Control } from '@/app/hooks/pos/useEnvioDianCajaPos';

const ETIQUETA = { MANUAL: 'Manual', AUTOMATICO: 'Automático' } as const;
const DESCRIPCION = {
  MANUAL: 'El tiquete se guarda al emitir y se envía a la DIAN con el botón «Enviar a la DIAN».',
  AUTOMATICO: 'Cada tiquete se envía a la DIAN en el momento de emitirlo.',
} as const;

export default function EnvioDianCajaPos({ e }: { e: Control }): React.ReactElement {
  const d = e.dialogo;
  return (
    <>
      <span className="flex items-center gap-2 text-sm">
        <Send className="h-4 w-4" /> Envío a la DIAN:
        <Badge variant={e.actual === 'AUTOMATICO' ? 'default' : 'secondary'} title={DESCRIPCION[e.actual]}>{ETIQUETA[e.actual]}</Badge>
        <Button type="button" size="sm" variant="ghost" onClick={e.abrir}>Cambiar</Button>
      </span>
      <Dialog open={d !== null} onOpenChange={(abierto) => { if (!abierto) e.cerrar(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Envío a la DIAN de esta caja</DialogTitle>
            <DialogDescription>Ahora es {ETIQUETA[e.actual].toLowerCase()}. El cambio lo confirma un supervisor con su PIN y queda auditado.</DialogDescription>
          </DialogHeader>
          {d ? (
            <form className="space-y-3" onSubmit={(ev) => { ev.preventDefault(); void e.guardar(); }}>
              <fieldset className="space-y-2" disabled={e.guardando}>
                {(['MANUAL', 'AUTOMATICO'] as const).map((m) => (
                  <label key={m} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                    <input type="radio" name="envio-dian" className="mt-1" checked={d.modo === m} onChange={() => e.cambiar('modo', m)} />
                    <span><span className="font-medium">{ETIQUETA[m]}{m === 'MANUAL' ? ' (por defecto)' : ''}</span><br /><span className="text-muted-foreground">{DESCRIPCION[m]}</span></span>
                  </label>
                ))}
              </fieldset>
              <div className="space-y-1">
                <Label htmlFor="envio-dian-supervisor">Supervisor que autoriza</Label>
                {d.cargando ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando supervisores…</p> : null}
                {d.errorSupervisores ? <p className="text-sm text-destructive">No se pudo cargar quién autoriza: {d.errorSupervisores}</p> : null}
                {!d.cargando && !d.errorSupervisores && d.supervisores.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nadie con los roles de «Roles que pueden autorizar» de la política puede autorizar en esta caja.</p>
                ) : null}
                {d.supervisores.length ? (
                  <select id="envio-dian-supervisor" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={d.supervisorId}
                    disabled={e.guardando} onChange={(ev) => e.cambiar('supervisorId', ev.target.value)}>
                    <option value="">Elige un supervisor</option>
                    {d.supervisores.map((x) => (
                      <option key={x.id} value={x.id} disabled={!x.tienePin}>{x.nombre}{x.tienePin ? '' : ' (sin PIN)'}</option>
                    ))}
                  </select>
                ) : null}
              </div>
              <div className="space-y-1">
                <Label htmlFor="envio-dian-pin">PIN del supervisor</Label>
                <Input id="envio-dian-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={8}
                  value={d.pin} disabled={e.guardando} onChange={(ev) => e.cambiar('pin', ev.target.value)} />
              </div>
              {d.modo === e.actual ? <p className="text-xs text-muted-foreground">Elige el otro modo para poder guardar.</p> : null}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={e.guardando} onClick={e.cerrar}>Cancelar</Button>
                <Button type="submit" disabled={!e.listo || e.guardando}>
                  {e.guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Guardar
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
