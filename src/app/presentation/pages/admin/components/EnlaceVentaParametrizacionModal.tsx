import Precarga from '@/app/presentation/components/common/Precarga';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { consultarEnlaceVentaConfig, guardarEnlaceVentaConfig, type CatalogosEnlaceVenta, type EnlaceVentaConfig } from '@/app/services/enlaceVentaConfigService';
const VACIO: EnlaceVentaConfig = { tipoPago: '', vigenciaAtribucionId: '', tipoProducto: '', metodoPago: '', monedaId: '', reglaContable: '' };
const CAMPOS: { key: keyof EnlaceVentaConfig; catalogo: keyof CatalogosEnlaceVenta; label: string; required?: boolean }[] = [
  { key: 'tipoPago', catalogo: 'tiposPago', label: 'Tipo de pago' },
  { key: 'vigenciaAtribucionId', catalogo: 'vigencias', label: 'Vigencia del enlace', required: true },
  { key: 'tipoProducto', catalogo: 'tiposProducto', label: 'Tipo de producto' },
  { key: 'metodoPago', catalogo: 'metodosPago', label: 'Método de pago' },
  { key: 'monedaId', catalogo: 'monedas', label: 'Moneda', required: true },
  { key: 'reglaContable', catalogo: 'reglasContables', label: 'Regla contable' },
];
export default function EnlaceVentaParametrizacionModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }): React.ReactElement {
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState<EnlaceVentaConfig>({ ...VACIO });
  const [catalogos, setCatalogos] = useState<CatalogosEnlaceVenta | null>(null);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setDirty(false);
    setLoading(true); setError(''); setCatalogos(null);
    consultarEnlaceVentaConfig().then((data) => {
      if (vigente) { setCatalogos(data.catalogos); setForm({ ...VACIO, ...data.configuracion }); }
    }).catch((err: unknown) => {
      if (vigente) { const msg = err instanceof Error ? err.message : 'No fue posible cargar los datos.'; setError(msg); toast.error(msg); }
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision]);
  useParametrizacionRealtime(['enlace-ventas', 'metodos-pago'], () => setRevision((v) => v + 1), open && !saving, dirty);
  const invalido = !catalogos || CAMPOS.some(({ key, catalogo, required }) => (required && !form[key]) || (form[key] && !catalogos[catalogo].some((item) => item.valor === form[key])));
  const guardar = async () => {
    if (invalido || saving) return;
    setSaving(true);
    try { await guardarEnlaceVentaConfig(form); toast.success('Parametrización del generador guardada.'); onOpenChange(false); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'No fue posible guardar.'); }
    finally { setSaving(false); }
  };
  return <Dialog open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }}>
    <DialogContent className="w-[calc(100%-2rem)] sm:max-w-4xl max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Parametrizar enlace de ventas</DialogTitle><DialogDescription>Selecciona las condiciones de los nuevos enlaces del tenant activo. La vigencia se aplica al enlace y las selecciones se guardan en su atribución.</DialogDescription></DialogHeader>
      {loading ? <Precarga variante="seccion" mensaje="Cargando parametrización" /> : error ? <p role="alert" className="text-destructive">{error}</p> : catalogos && <div className="grid gap-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
        {CAMPOS.map(({ key, catalogo, label, required }) => {
          const opciones = catalogos[catalogo], valido = !form[key] || opciones.some((item) => item.valor === form[key]);
          return <div key={key} className="space-y-2"><Label htmlFor={'enlace-' + key}>{label}{required ? ' *' : ''}</Label>
            <Select value={form[key] || '__vacio__'} onValueChange={(value) => { setDirty(true); setForm((prev) => ({ ...prev, [key]: value === '__vacio__' ? '' : value })); }} disabled={saving}>
              <SelectTrigger id={'enlace-' + key}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="__vacio__">{required ? 'Seleccionar ' + label.toLowerCase() : 'Sin ' + label.toLowerCase()}</SelectItem>
                {!valido && <SelectItem value={form[key]} disabled>Selección no disponible</SelectItem>}
                {opciones.map((item) => <SelectItem key={item.valor} value={item.valor}>{item.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
            {!opciones.length && <p className="text-xs text-muted-foreground">No hay opciones activas para este tenant.</p>}
            {!valido && <p className="text-xs text-destructive">Actualiza esta selección antes de guardar.</p>}
          </div>;
        })}
      </div>}
      <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={loading || saving} onClick={() => setRevision((v) => v + 1)}>Recargar</Button><Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="button" disabled={loading || saving || !!error || invalido} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar parametrización'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
