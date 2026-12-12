import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type TiempoSeguridad } from '@/app/services/seguridadAlertasService';
import { etiquetaTiempo } from '@/app/services/seguridad/tiemposSeguridad';
import { useCatalogoTiemposSeguridad } from './hooks/useCatalogoTiemposSeguridad';
type Props = { open: boolean; onOpenChange: (v: boolean) => void; onSaved: (items: TiempoSeguridad[]) => void };
export default function CatalogoTiemposSeguridadModal({ open, onOpenChange, onSaved }: Props) {
  const {
    items,
    cantidad,
    unidad,
    editando,
    loading,
    saving,
    error,
    cargar,
    agregar,
    guardar,
    cambiarCantidad,
    cambiarUnidad,
    limpiar,
    editar,
    quitar,
  } = useCatalogoTiemposSeguridad({ open, onOpenChange, onSaved });

  return <Dialog open={open} onOpenChange={(v) => { if (!saving) onOpenChange(v); }}><DialogContent className="sm:max-w-2xl max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Parametrizar tiempos</DialogTitle><DialogDescription>Crea las opciones del selector con una cantidad y minutos u horas. No se crean tiempos por defecto. Los cambios del catálogo se guardan aquí; asignar una ventana requiere Guardar en la pantalla principal.</DialogDescription></DialogHeader>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="tiempo-cantidad">Cantidad</Label><Input id="tiempo-cantidad" type="text" inputMode="numeric" placeholder="Escribir cantidad" value={cantidad} disabled={loading || saving} onChange={(e) => cambiarCantidad(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="tiempo-unidad">Unidad</Label><Select value={unidad} onValueChange={cambiarUnidad} disabled={loading || saving}><SelectTrigger id="tiempo-unidad"><SelectValue placeholder="Seleccionar unidad" /></SelectTrigger><SelectContent><SelectItem value="MINUTOS">Minutos</SelectItem><SelectItem value="HORAS">Horas</SelectItem></SelectContent></Select></div></div>
    <div className="flex gap-2"><Button type="button" disabled={loading || saving} onClick={agregar}>{editando == null ? 'Agregar tiempo' : 'Actualizar tiempo'}</Button><Button type="button" variant="outline" disabled={saving} onClick={limpiar}>Limpiar campos</Button></div>
    <p className="text-xs text-muted-foreground">Las ventanas admiten hasta 24 horas; el tiempo entre alertas, hasta 168 horas. Un tiempo en uso debe reemplazarse en las ventanas antes de retirarlo.</p>
    <div className="max-h-64 space-y-2 overflow-y-auto">{loading ? <Precarga variante="seccion" mensaje="Cargando" /> : !items.length ? <p>Sin tiempos parametrizados.</p> : items.map((t) => <div key={t.minutos} className="flex items-center justify-between gap-2 rounded border p-2"><span>{etiquetaTiempo(t)}{t.unidad === 'HORAS' ? ' = ' + t.minutos + ' minutos' : ''}</span><div className="flex gap-1"><Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => editar(t)}>Editar</Button><Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => quitar(t)}>Quitar</Button></div></div>)}</div>
    <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={saving || loading} onClick={() => void cargar()}>Recargar</Button><Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={saving || loading || !!error} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar tiempos'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
