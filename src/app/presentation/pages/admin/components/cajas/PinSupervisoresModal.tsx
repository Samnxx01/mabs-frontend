/**
 * «PIN de supervisores»: quién puede autorizar según «Roles que pueden autorizar» de cada política (su alcance), el
 * estado de su PIN, el PIN propio del usuario autenticado y restablecer el de otro. Solo presentación.
 * EN: Supervisor PIN modal (presentation only).
 */
import { KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { EstadoPinSupervisor } from '@/app/services/cajasParametrizacionService';
import { usePinSupervisores } from '../hooks/usePinSupervisores';
import { fechaHora, resumenAlcance } from './cajasUtils';

type Props = { politicaInicial: string | null; onClose: () => void };

const textoPin = (p: EstadoPinSupervisor) => {
  if (p.bloqueadoHasta) return `Bloqueado hasta ${fechaHora(p.bloqueadoHasta)}`;
  if (!p.configurado) return 'Sin PIN';
  return `${p.modo === 'ALEATORIO' ? 'Aleatorio' : 'Personalizado'} · ${p.usos} uso(s)`;
};

export default function PinSupervisoresModal({ politicaInicial, onClose }: Props) {
  const m = usePinSupervisores(politicaInicial);
  const politicas = m.panel?.politicas ?? [];
  const elegida = politicas.find((p) => p.codigo === m.politica) ?? null;
  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-3xl overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5" /> PIN de supervisores</DialogTitle>
          <DialogDescription>
            Cuando una operación exige supervisor, en el POS el supervisor elige su nombre y digita su PIN personal. Cada
            uno crea el suyo; aquí solo se ve si lo tiene y se puede restablecer. Pueden autorizar los usuarios con los
            roles de «Roles que pueden autorizar» de la política.
          </DialogDescription>
        </DialogHeader>
        {m.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{m.error}</div> : null}
        <div className="space-y-1">
          <Label htmlFor="pin-politica">Política</Label>
          <select id="pin-politica" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={m.politica} onChange={(e) => m.elegirPolitica(e.target.value)}>
            <option value="">Todas las políticas</option>
            {(m.politica && !elegida ? [{ codigo: m.politica, nombre: m.politica }] : []).concat(politicas).map((p) => (
              <option key={p.codigo} value={p.codigo}>{p.codigo} · {p.nombre}</option>
            ))}
          </select>
          {elegida ? (
            <p className="text-xs text-muted-foreground">
              Alcance: {resumenAlcance(elegida)} · Roles que autorizan: {elegida.rolesSupervisores.join(', ') || 'ninguno (defínelos en la pestaña «Autorizaciones de supervisores»)'}
              {elegida.rige ? '' : ' · No rige ahora'}
            </p>
          ) : null}
        </div>
        {m.cargando ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando supervisores…</p> : null}
        {!m.cargando && m.panel && m.panel.supervisores.length === 0 ? (
          <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
            Ningún usuario del tenant tiene los roles que autorizan en esta política. Agrega roles en «Autorizaciones de
            supervisores» o asigna esos roles a los usuarios.
          </p>
        ) : null}
        {m.panel?.supervisores.length ? (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Supervisor</TableHead><TableHead>Roles</TableHead><TableHead>Políticas</TableHead><TableHead>PIN</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {m.panel.supervisores.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.nombre}{s.propio ? <span className="ml-1 text-xs text-muted-foreground">(tú)</span> : null}</TableCell>
                  <TableCell className="text-xs">{s.roles.join(', ')}</TableCell>
                  <TableCell className="text-xs">{s.politicas.join(', ')}</TableCell>
                  <TableCell className="text-xs">{textoPin(s.pin)}<span className="block text-muted-foreground">Último uso: {fechaHora(s.pin.ultimoUsoEn)}</span></TableCell>
                  <TableCell className="text-right">
                    {s.propio || !s.pin.configurado ? null : m.porRestablecer === s.id ? (
                      <span className="inline-flex gap-1">
                        <Button size="sm" variant="destructive" disabled={m.guardando} onClick={() => void m.restablecer(s.id)}>Confirmar</Button>
                        <Button size="sm" variant="outline" disabled={m.guardando} onClick={() => m.setPorRestablecer(null)}>No</Button>
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" disabled={m.guardando} onClick={() => m.setPorRestablecer(s.id)}>Restablecer</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
        {m.panel?.puedoCrearPin ? (
          <form className="space-y-3 rounded-md border p-3" onSubmit={(e) => { e.preventDefault(); void m.guardarMiPin(); }}>
            <p className="text-sm font-medium">Mi PIN de supervisor</p>
            {m.pinGenerado ? (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
                Tu PIN: <span className="font-mono text-lg font-semibold tracking-widest">{m.pinGenerado}</span>
                <span className="block text-xs">Anótalo: no se volverá a mostrar.</span>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="radio" name="modo-pin" checked={m.modo === 'ALEATORIO'} onChange={() => m.setModo('ALEATORIO')} /> Generar aleatorio (6 dígitos)</label>
              <label className="flex items-center gap-2"><input type="radio" name="modo-pin" checked={m.modo === 'PERSONALIZADO'} onChange={() => m.setModo('PERSONALIZADO')} /> Personalizado</label>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {m.modo === 'PERSONALIZADO' ? (
                <div className="space-y-1">
                  <Label htmlFor="mi-pin">PIN (4 a 8 dígitos)</Label>
                  <Input id="mi-pin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={8} value={m.pin} disabled={m.guardando} onChange={(e) => m.setPin(e.target.value)} />
                </div>
              ) : null}
              <div className="space-y-1">
                <Label htmlFor="mi-contrasena">Tu contraseña de inicio de sesión</Label>
                <Input id="mi-contrasena" type="password" autoComplete="current-password" maxLength={200} value={m.contrasena} disabled={m.guardando} onChange={(e) => m.setContrasena(e.target.value)} />
              </div>
            </div>
            <Button type="submit" disabled={m.guardando || !m.contrasena || (m.modo === 'PERSONALIZADO' && m.pin.length < 4)}>
              {m.guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Guardar mi PIN
            </Button>
          </form>
        ) : (
          <p className="text-xs text-muted-foreground">Tu rol no está en «Roles que pueden autorizar» de ninguna política, así que no necesitas PIN.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
