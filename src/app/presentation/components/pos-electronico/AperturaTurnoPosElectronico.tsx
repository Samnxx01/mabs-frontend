/**
 * Apertura de turno del POS electrónico: caja libre y base de efectivo. Solo presentación (estado en `useTurnoPosElectronico`).
 * EN: Shift opening form of the POS electronic screen (presentation only).
 */
import { Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CampoInput, CampoSelect } from '@/app/presentation/components/compras/CompraUi';
import type { useTurnoPosElectronico } from '@/app/hooks/pos/useTurnoPosElectronico';

export default function AperturaTurnoPosElectronico({ t }: { t: ReturnType<typeof useTurnoPosElectronico> }): React.ReactElement {
  const opciones = t.cajasLibres.map((c) => ({ valor: c._id, etiqueta: `${c.codigo} — ${c.nombre} (${c.bodega})` }));
  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Unlock className="h-5 w-5" /> Abrir turno</CardTitle>
        <CardDescription>El tiquete POS usa el turno y la caja del POS: el cierre concilia ambos tipos de venta.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <CampoSelect etiqueta="Caja" valor={t.apertura.cajaId} opciones={opciones} onCambio={(cajaId) => t.setApertura((a) => ({ ...a, cajaId }))} />
        {opciones.length === 0 ? <p className="text-xs text-muted-foreground">No hay cajas libres. Cree una caja o cierre el turno que la ocupa.</p> : null}
        <CampoInput etiqueta="Base de efectivo" tipo="number" valor={t.apertura.base} deshabilitado={t.baseBloqueada}
          onCambio={(base) => t.setApertura((a) => ({ ...a, base }))} />
        {t.textoApertura ? <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">{t.textoApertura}</p> : null}
        {t.errorReglaApertura ? <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">{t.errorReglaApertura}</p> : null}
        <Button className="w-full" disabled={!t.apertura.cajaId || t.ocupado} onClick={() => { void t.abrirTurno(); }}>Abrir turno</Button>
      </CardContent>
    </Card>
  );
}
