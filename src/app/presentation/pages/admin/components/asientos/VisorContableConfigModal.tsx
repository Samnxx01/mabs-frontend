import { Loader2, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { PeriodoInicialVisor } from '@/app/services/inventarioService';
import type { EstadoAsientos } from '../hooks/useAsientosContables';
import { useVisorContableModal } from '../hooks/useVisorContableModal';
import { MESES, PERIODOS_INICIALES } from './asientosUtils';

/** Botón y modal para parametrizar el periodo y los totales del visualizador de asientos. */
export default function VisorContableConfigModal({ estado }: { estado: EstadoAsientos }) {
  const modal = useVisorContableModal(estado.visor, estado.guardarVisor);
  const { borrador, cambiar, saving } = modal;

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={modal.abrir}>
        <SlidersHorizontal className="h-4 w-4" />Parametrizar
      </Button>
      <Dialog open={modal.abierto} onOpenChange={modal.setAbierto}>
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-2xl overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Parametrización del visualizador de asientos</DialogTitle>
          </DialogHeader>
          {modal.error ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{modal.error}</div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="visor-zona">Nombre de la zona horaria</Label>
              <Input id="visor-zona" maxLength={60} value={borrador.zonaNombre} disabled={saving}
                onChange={(e) => cambiar({ zonaNombre: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visor-desfase">Diferencia con UTC (horas)</Label>
              <Input id="visor-desfase" type="number" min={-12} max={14} step={1} value={borrador.desfaseHorarioHoras} disabled={saving}
                onChange={(e) => cambiar({ desfaseHorarioHoras: Number(e.target.value) })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="visor-anios">Años anteriores que se ofrecen</Label>
              <Input id="visor-anios" type="number" min={0} max={30} step={1} value={borrador.aniosHaciaAtras} disabled={saving}
                onChange={(e) => cambiar({ aniosHaciaAtras: Number(e.target.value) })} />
            </div>
            <div className="space-y-2">
              <Label>Periodo con el que abre</Label>
              <Select value={borrador.periodoInicial} disabled={saving}
                onValueChange={(valor) => cambiar({ periodoInicial: valor as PeriodoInicialVisor })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PERIODOS_INICIALES.map((opcion) => <SelectItem key={opcion.codigo} value={opcion.codigo}>{opcion.etiqueta}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {borrador.periodoInicial === 'FIJO' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="visor-anio-fijo">Año fijo</Label>
                  <Input id="visor-anio-fijo" type="number" min={2000} max={2100} value={borrador.anioFijo ?? ''} disabled={saving}
                    onChange={(e) => cambiar({ anioFijo: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>Mes fijo</Label>
                  <Select value={String(borrador.mesFijo ?? 0)} disabled={saving} onValueChange={(valor) => cambiar({ mesFijo: Number(valor) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {borrador.permitirTodoElAnio ? <SelectItem value="0">Todo el año</SelectItem> : null}
                      {MESES.map((nombre, indice) => <SelectItem key={nombre} value={String(indice + 1)}>{nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : null}
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <Switch checked={borrador.permitirTodoElAnio} disabled={saving}
                onCheckedChange={(valor) => cambiar({ permitirTodoElAnio: valor })} />
              Permitir consultar todo el año
            </label>
          </div>
          <div className="space-y-2">
            <Label>Totales del periodo (visible, etiqueta y orden)</Label>
            {borrador.totales.map((total) => (
              <div key={total.codigo} className="flex items-center gap-2">
                <Switch checked={total.visible} disabled={saving} aria-label={`Mostrar ${total.etiqueta}`}
                  onCheckedChange={(visible) => modal.cambiarTotal(total.codigo, { visible })} />
                <Input className="flex-1" maxLength={60} value={total.etiqueta} disabled={saving} aria-label={`Etiqueta de ${total.codigo}`}
                  onChange={(e) => modal.cambiarTotal(total.codigo, { etiqueta: e.target.value })} />
                <Input className="w-20" type="number" min={1} max={99} value={total.orden} disabled={saving} aria-label={`Orden de ${total.etiqueta}`}
                  onChange={(e) => modal.cambiarTotal(total.codigo, { orden: Number(e.target.value) })} />
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              Entradas y salidas solo aplican a «Asientos por movimiento»; «Sin contabilizar», a «Ventas y membresías».
              La parametrización es general y no cambia el cierre contable, que sigue en hora Colombia.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => modal.setAbierto(false)}>Cancelar</Button>
            <Button type="button" disabled={saving} onClick={() => void modal.guardar()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
