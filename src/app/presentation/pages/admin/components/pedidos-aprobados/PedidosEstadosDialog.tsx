import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Plus, Settings2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ESTADO_FORM_VACIO } from '../../hooks/pedidosAprobadosCarritoTipos';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'guardarEstadoCatalogo' | 'estadosPedido' | 'estadosOpen' | 'setEstadosOpen' | 'estadosLoading' | 'estadoSaving' | 'estadoForm' | 'setEstadoForm'>;

/** Sección de Pedidos aprobados (PedidosEstadosDialog); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosEstadosDialog({ guardarEstadoCatalogo, estadosPedido, estadosOpen, setEstadosOpen, estadosLoading, estadoSaving, estadoForm, setEstadoForm }: Props) {
  return (
      <Dialog open={estadosOpen} onOpenChange={setEstadosOpen}>
        <DialogContent className="flex max-h-[90vh] w-[calc(100vw-1rem)] max-w-4xl flex-col overflow-hidden bg-card p-4 text-card-foreground sm:p-6">
          <DialogHeader className="shrink-0 pr-8 text-left">
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-primary" /> Parametrizar estados del pedido
            </DialogTitle>
          </DialogHeader>
          <p className="shrink-0 text-sm text-muted-foreground">
            Define las etapas que verá el cliente desde la aprobación de la factura hasta el despacho.
          </p>
          <div className="grid min-h-0 flex-1 gap-4 overflow-auto lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
            <div className="space-y-2">
              {estadosLoading ? (
                <div className="py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></div>
              ) : estadosPedido.map((estado) => (
                <button
                  key={estado.codigo}
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-md border border-border p-3 text-left hover:bg-muted/40"
                  onClick={() => setEstadoForm({
                    id: estado.id,
                    codigo: estado.codigo,
                    nombre: estado.nombre,
                    descripcion: estado.descripcion,
                    orden: estado.orden,
                    color: estado.color,
                    esInicial: estado.esInicial,
                    esFinal: estado.esFinal,
                    activo: estado.activo,
                  })}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: estado.color }} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{estado.orden}. {estado.nombre}</span>
                      <span className="block truncate text-xs text-muted-foreground">{estado.codigo}</span>
                    </span>
                  </span>
                  <Badge variant={estado.activo ? 'default' : 'outline'}>{estado.activo ? 'Activo' : 'Inactivo'}</Badge>
                </button>
              ))}
              <Button type="button" variant="outline" className="w-full" onClick={() => setEstadoForm({ ...ESTADO_FORM_VACIO, orden: (estadosPedido[estadosPedido.length - 1]?.orden || 0) + 10 })}>
                <Plus className="mr-2 h-4 w-4" /> Nuevo estado
              </Button>
            </div>
            <div className="h-fit space-y-3 rounded-md border border-border bg-muted/20 p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium" htmlFor="pedido-estado-codigo">Código</label>
                  <Input id="pedido-estado-codigo" value={estadoForm.codigo} disabled={Boolean(estadoForm.id)} onChange={(e) => setEstadoForm((prev) => ({ ...prev, codigo: e.target.value.toUpperCase().replace(/\s+/g, '_') }))} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium" htmlFor="pedido-estado-orden">Orden</label>
                  <Input readOnly aria-description="Orden asignado automáticamente al guardar" id="pedido-estado-orden" type="number" min={0} value={estadoForm.orden} onChange={(e) => setEstadoForm((prev) => ({ ...prev, orden: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium" htmlFor="pedido-estado-nombre">Nombre visible</label>
                <Input id="pedido-estado-nombre" value={estadoForm.nombre} onChange={(e) => setEstadoForm((prev) => ({ ...prev, nombre: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium" htmlFor="pedido-estado-descripcion">Descripción</label>
                <Input id="pedido-estado-descripcion" value={estadoForm.descripcion} onChange={(e) => setEstadoForm((prev) => ({ ...prev, descripcion: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium" htmlFor="pedido-estado-color">Color</label>
                <div className="flex gap-2">
                  <Input id="pedido-estado-color" type="color" className="w-14 p-1" value={estadoForm.color} onChange={(e) => setEstadoForm((prev) => ({ ...prev, color: e.target.value }))} />
                  <Input value={estadoForm.color} onChange={(e) => setEstadoForm((prev) => ({ ...prev, color: e.target.value }))} />
                </div>
              </div>
              <div className="grid gap-2 text-sm">
                {[
                  ['activo', 'Estado activo'],
                  ['esInicial', 'Estado inicial'],
                  ['esFinal', 'Finaliza el seguimiento'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2">
                    <input type="checkbox" checked={Boolean(estadoForm[key as 'activo' | 'esInicial' | 'esFinal'])} onChange={(e) => setEstadoForm((prev) => ({ ...prev, [key]: e.target.checked }))} />
                    {label}
                  </label>
                ))}
              </div>
              <Button type="button" className="w-full" disabled={estadoSaving} onClick={() => void guardarEstadoCatalogo()}>
                {estadoSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Settings2 className="mr-2 h-4 w-4" />}
                Guardar estado
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
  );
}
