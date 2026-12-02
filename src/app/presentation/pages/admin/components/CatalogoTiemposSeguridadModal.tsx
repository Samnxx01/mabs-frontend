import Precarga from '@/app/presentation/components/common/Precarga';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { seguridadAlertasService, type TiempoSeguridad } from '@/app/services/seguridadAlertasService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { etiquetaTiempo } from './SelectorTiempoSeguridad';
type Props = { open: boolean; onOpenChange: (v: boolean) => void; onSaved: (items: TiempoSeguridad[]) => void };
export default function CatalogoTiemposSeguridadModal({ open, onOpenChange, onSaved }: Props) {
  const [items, setItems] = useState<TiempoSeguridad[]>([]), [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState<'MINUTOS' | 'HORAS' | ''>('');
  const [editando, setEditando] = useState<number | null>(null), [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState('');
  const cargar = useCallback(async () => {
    setLoading(true); setError('');
    try { const cfg = await seguridadAlertasService.obtener(); setItems(cfg.catalogoTiempos || []); setDirty(false); setCantidad(''); setUnidad(''); setEditando(null); }
    catch (e) { const msg = e instanceof Error ? e.message : 'No se pudo cargar el catálogo.'; setError(msg); toast.error(msg); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (open) void cargar(); }, [open, cargar]);
  useParametrizacionRealtime(['seguridad'], cargar, open && !saving, dirty);
  const agregar = () => {
    const valor = Number(cantidad), minutos = valor * (unidad === 'HORAS' ? 60 : 1);
    if (!cantidad.trim() || !unidad || !Number.isSafeInteger(valor) || valor < 1 || minutos > 10080) { toast.error('Indica una cantidad entera positiva y minutos u horas, hasta 10.080 minutos.'); return; }
    if (items.some((t) => t.minutos === minutos && t.minutos !== editando)) { toast.error('Ya existe un tiempo equivalente.'); return; }
    if (items.length >= 200 && editando == null) { toast.error('El catálogo admite hasta 200 tiempos.'); return; }
    setItems((prev) => [...prev.filter((t) => t.minutos !== editando), { cantidad: valor, unidad, minutos }].sort((a, b) => a.minutos - b.minutos));
    setCantidad(''); setUnidad(''); setEditando(null); setDirty(true);
  };
  const guardar = async () => {
    if (cantidad || unidad) { toast.info('Agrega o cancela primero el tiempo que estás editando.'); return; }
    setSaving(true);
    try { const rows = await seguridadAlertasService.guardarTiempos(items); onSaved(rows); toast.success('Catálogo de tiempos guardado.'); onOpenChange(false); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { setSaving(false); }
  };
  return <Dialog open={open} onOpenChange={(v) => { if (!saving) onOpenChange(v); }}><DialogContent className="sm:max-w-2xl max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Parametrizar tiempos</DialogTitle><DialogDescription>Crea las opciones del selector con una cantidad y minutos u horas. No se crean tiempos por defecto. Los cambios del catálogo se guardan aquí; asignar una ventana requiere Guardar en la pantalla principal.</DialogDescription></DialogHeader>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="tiempo-cantidad">Cantidad</Label><Input id="tiempo-cantidad" type="text" inputMode="numeric" placeholder="Escribir cantidad" value={cantidad} disabled={loading || saving} onChange={(e) => { if (/^\d*$/.test(e.target.value)) { setCantidad(e.target.value); setDirty(true); } }} /></div><div className="space-y-2"><Label htmlFor="tiempo-unidad">Unidad</Label><Select value={unidad} onValueChange={(v) => { setUnidad(v as 'MINUTOS' | 'HORAS'); setDirty(true); }} disabled={loading || saving}><SelectTrigger id="tiempo-unidad"><SelectValue placeholder="Seleccionar unidad" /></SelectTrigger><SelectContent><SelectItem value="MINUTOS">Minutos</SelectItem><SelectItem value="HORAS">Horas</SelectItem></SelectContent></Select></div></div>
    <div className="flex gap-2"><Button type="button" disabled={loading || saving} onClick={agregar}>{editando == null ? 'Agregar tiempo' : 'Actualizar tiempo'}</Button><Button type="button" variant="outline" disabled={saving} onClick={() => { setCantidad(''); setUnidad(''); setEditando(null); }}>Limpiar campos</Button></div>
    <p className="text-xs text-muted-foreground">Las ventanas admiten hasta 24 horas; el tiempo entre alertas, hasta 168 horas. Un tiempo en uso debe reemplazarse en las ventanas antes de retirarlo.</p>
    <div className="max-h-64 space-y-2 overflow-y-auto">{loading ? <Precarga variante="seccion" mensaje="Cargando" /> : !items.length ? <p>Sin tiempos parametrizados.</p> : items.map((t) => <div key={t.minutos} className="flex items-center justify-between gap-2 rounded border p-2"><span>{etiquetaTiempo(t)}{t.unidad === 'HORAS' ? ' = ' + t.minutos + ' minutos' : ''}</span><div className="flex gap-1"><Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => { setDirty(true); setEditando(t.minutos); setCantidad(String(t.cantidad)); setUnidad(t.unidad); }}>Editar</Button><Button type="button" size="sm" variant="outline" disabled={saving} onClick={() => { setItems((prev) => prev.filter((r) => r.minutos !== t.minutos)); setDirty(true); if (editando === t.minutos) { setEditando(null); setCantidad(''); setUnidad(''); } }}>Quitar</Button></div></div>)}</div>
    <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={saving || loading} onClick={() => void cargar()}>Recargar</Button><Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={saving || loading || !!error} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar tiempos'}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
