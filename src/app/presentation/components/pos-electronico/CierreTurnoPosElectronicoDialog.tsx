/**
 * Cierre del turno desde el POS electrónico (mismo cierre del POS: concilia ventas y tiquetes). Respeta el arqueo
 * ciego: con `saldoOculto` no muestra el efectivo esperado. Solo presentación.
 * EN: Shift closing dialog (presentation only; honours blind cash count).
 */
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoInput } from '@/app/presentation/components/compras/CompraUi';
import type { useTurnoPosElectronico } from '@/app/hooks/pos/useTurnoPosElectronico';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CIERRE_TURNO } from '@/app/presentation/components/ayuda/contenidos/ayudaCajasPos';

const cop = (n: number): string => `$ ${n.toLocaleString('es-CO')}`;

export default function CierreTurnoPosElectronicoDialog({ t }: { t: ReturnType<typeof useTurnoPosElectronico> }): React.ReactElement | null {
  if (!t.turno) return null;
  const turno = t.turno;
  const diferencia = (Number(t.cierre.contado) || 0) - t.efectivoEsperado;
  return (
    <Dialog open={t.cierre.abierto} onOpenChange={(abierto) => t.setCierre((c) => ({ ...c, abierto }))}>
      <DialogContent>
        <DialogHeader><DialogTitle>Cerrar turno</DialogTitle></DialogHeader>
        <AyudaFlujo id="btn-ayuda-cierre-turno-pos-e" tema="cierre de turno" bloques={AYUDA_CIERRE_TURNO} />
        <div className="space-y-3 text-sm">
          <p className="flex justify-between"><span>Base</span><span>{cop(turno.apertura.baseEfectivo)}</span></p>
          {turno.saldoOculto ? <p className="text-muted-foreground">Arqueo ciego: cuente el efectivo y digite el valor.</p> : (
            <>
              <p className="flex justify-between"><span>Efectivo neto de ventas</span><span>{cop(turno.totales.efectivo)}</span></p>
              <p className="flex justify-between font-medium"><span>Efectivo esperado</span><span>{cop(t.efectivoEsperado)}</span></p>
            </>
          )}
          <CampoInput etiqueta="Efectivo contado" tipo="number" valor={t.cierre.contado} onCambio={(contado) => t.setCierre((c) => ({ ...c, contado }))} />
          {turno.saldoOculto ? null : (
            <p className="flex justify-between"><span>Diferencia</span><span className={diferencia !== 0 ? 'font-semibold text-destructive' : ''}>{cop(diferencia)}</span></p>
          )}
          <CampoInput etiqueta="Observación" valor={t.cierre.observacion} onCambio={(observacion) => t.setCierre((c) => ({ ...c, observacion }))} />
          <Button className="w-full" onClick={() => { void t.cerrarTurno(); }} disabled={t.ocupado || t.cierre.contado === ''}>
            {t.ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Confirmar cierre
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
