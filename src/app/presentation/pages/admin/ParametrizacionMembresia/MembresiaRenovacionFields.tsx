import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { opcionesConValorGuardado, vigenciaDesdeHoras, type RenovacionForm, type UnidadVigencia } from './membresiaEdicion';

type Props = {
  id: string; value: RenovacionForm; onChange: (value: RenovacionForm) => void;
  tiposPago: { codigo: string; nombre: string; duracionHoras?: number | null }[];
  reglas: { codigo: string; nombre: string }[]; disabled?: boolean;
};
export default function MembresiaRenovacionFields({ id, value, onChange, tiposPago, reglas, disabled }: Props) {
  const update = (patch: Partial<RenovacionForm>) => onChange({ ...value, ...patch });
  const tipos = opcionesConValorGuardado(tiposPago.map(tipo => ({ value: tipo.codigo, label: tipo.nombre, aliases: [tipo.nombre] })), value.tipoPagos);
  const contables = opcionesConValorGuardado(reglas.map(regla => ({ value: regla.codigo, label: regla.nombre })), value.reglaContableCodigo);
  return <fieldset disabled={disabled} className="space-y-4 rounded-lg border p-4">
    <legend className="px-1 text-sm font-semibold">Tarifa de renovacion</legend>
    <div className="flex items-center gap-2"><Checkbox id={id + '-habilitada'} checked={value.habilitada} onCheckedChange={checked => update({ habilitada: checked === true })} /><Label htmlFor={id + '-habilitada'}>Habilitar un precio para pagos posteriores</Label></div>
    <p className="text-xs text-muted-foreground">El primer pago usa el precio inicial. La renovacion conserva la membresia y su referido; amplia la vigencia cuando se aprueba el pago. Utiliza la misma moneda y los medios de pago del plan.</p>
    {value.habilitada && <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor={id + '-precio'}>Precio de renovacion *</Label><Input id={id + '-precio'} type="number" min="0.01" step="0.01" value={value.precioMembresia} onChange={event => update({ precioMembresia: event.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor={id + '-periodo'}>Tipo de pago *</Label><Select value={tipos.value} onValueChange={tipoPagos => {
          // Si aún no hay vigencia, se sugiere la del tipo de pago elegido; después se puede cambiar libremente.
          const duracion = tiposPago.find(tipo => tipo.codigo === tipoPagos)?.duracionHoras;
          update({ tipoPagos, ...(!value.duracionValor ? vigenciaDesdeHoras(duracion) : {}) });
        }}><SelectTrigger id={id + '-periodo'}><SelectValue placeholder="Seleccionar tipo de pago" /></SelectTrigger><SelectContent>{tipos.options.map(tipo => <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>)}</SelectContent></Select></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor={id + '-vigencia'}>Vigencia de la renovacion *</Label><Input id={id + '-vigencia'} type="number" min="1" step="1" placeholder="Ej: 30" value={value.duracionValor} onChange={event => update({ duracionValor: event.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor={id + '-vigencia-unidad'}>Unidad</Label><Select value={value.duracionUnidad} onValueChange={(duracionUnidad: UnidadVigencia) => update({ duracionUnidad })}><SelectTrigger id={id + '-vigencia-unidad'}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="HORAS">Horas</SelectItem><SelectItem value="DIAS">Dias</SelectItem></SelectContent></Select></div>
      </div>
      <div className="space-y-2"><Label htmlFor={id + '-regla'}>Regla contable de renovacion</Label><Select value={contables.value || '__none__'} onValueChange={reglaContableCodigo => update({ reglaContableCodigo: reglaContableCodigo === '__none__' ? '' : reglaContableCodigo })}><SelectTrigger id={id + '-regla'}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__none__">Sin regla contable</SelectItem>{contables.options.map(regla => <SelectItem key={regla.value} value={regla.value}>{regla.label}</SelectItem>)}</SelectContent></Select></div>
      <div className="flex items-center gap-2"><Checkbox id={id + '-comisiones'} checked={value.generaComisiones} onCheckedChange={checked => update({ generaComisiones: checked === true })} /><Label htmlFor={id + '-comisiones'}>Generar comisiones sobre el valor pagado en la renovacion</Label></div>
    </>}
  </fieldset>;
}
