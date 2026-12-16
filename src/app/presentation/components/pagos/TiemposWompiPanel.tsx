import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTiemposWompi } from '@/app/hooks/useTiemposWompi';
import type { DominioPagoWompi, DuracionWompi } from '@/app/services/tiemposWompiService';

export default function TiemposWompiPanel({ dominio }: { dominio: DominioPagoWompi }) {
  const { form, loading, saving, error, cambiar, guardar, recargar } = useTiemposWompi(dominio);
  return <section className="rounded-xl border bg-card p-4 space-y-4">
    <h2 className="text-lg font-semibold">Tiempos de pago Wompi - {dominio === 'membresia' ? 'Membresías' : 'Productos'}</h2>
    <p className="text-sm text-muted-foreground">La espera de confirmación limita el monitoreo en pantalla. No rechaza el pago: su estado se confirma con Wompi. El timeout HTTP limita cada petición a la pasarela.</p>
    {loading ? <p role="status">Cargando tiempos...</p> : error ? <p role="alert">{error}</p> : form &&
      <div className="grid gap-4 sm:grid-cols-2">{(['esperaConfirmacion', 'timeoutHttp'] as const).map(key =>
        <div key={key} className="space-y-2">
          <Label htmlFor={`${dominio}-${key}`}>{key === 'esperaConfirmacion' ? 'Espera de confirmación' : 'Timeout de cada petición HTTP'}</Label>
          <div className="flex gap-2">
            <Input id={`${dominio}-${key}`} type="number" min="0.000001" step="any" value={form[key].valor} disabled={saving}
              onChange={event => cambiar(key, { valor: Number(event.target.value) })} />
            <Select value={form[key].unidad} disabled={saving} onValueChange={unidad => cambiar(key, { unidad: unidad as DuracionWompi['unidad'] })}>
              <SelectTrigger aria-label={`Unidad de ${key === 'esperaConfirmacion' ? 'espera' : 'timeout HTTP'}`}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="MINUTOS">Minutos</SelectItem><SelectItem value="HORAS">Horas</SelectItem><SelectItem value="DIAS">Días</SelectItem></SelectContent>
            </Select>
          </div>
        </div>)}</div>}
    <div className="flex justify-end gap-2"><Button variant="outline" disabled={loading || saving} onClick={recargar}>Recargar</Button>
      <Button disabled={!form || loading || saving || !!error} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar tiempos'}</Button></div>
  </section>;
}
