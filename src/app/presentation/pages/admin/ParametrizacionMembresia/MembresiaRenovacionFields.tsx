/**
 * @module
 * Vista controlada de la tarifa de renovacion.
 * Recibe value y onChange; no persiste datos. La sugerencia de vigencia se resuelve en seleccionarTipoPagoRenovacion.
 */
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import type { VigenciaAtribucionRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { opcionesConValorGuardado, opcionesVigenciaRenovacion, seleccionarTipoPagoRenovacion, type RenovacionForm } from '@/app/services/admin/membresiaEdicionService';

type Props = {
  id: string; value: RenovacionForm; onChange: (value: RenovacionForm) => void;
  tiposPago: { codigo: string; nombre: string; duracionHoras?: number | null }[];
  reglas: { codigo: string; nombre: string }[]; disabled?: boolean;
  /** Catálogo de vigencias y apertura de su submodal. */
  vigencias: VigenciaAtribucionRow[]; onParametrizarVigencias: () => void;
};
export default function MembresiaRenovacionFields({ id, value, onChange, tiposPago, reglas, disabled, vigencias, onParametrizarVigencias }: Props) {
  const update = (patch: Partial<RenovacionForm>) => onChange({ ...value, ...patch });
  const tipos = opcionesConValorGuardado(tiposPago.map(tipo => ({ value: tipo.codigo, label: tipo.nombre, aliases: [tipo.nombre] })), value.tipoPagos);
  const contables = opcionesConValorGuardado(reglas.map(regla => ({ value: regla.codigo, label: regla.nombre })), value.reglaContableCodigo);
  const vigencia = opcionesVigenciaRenovacion(vigencias, value);
  const elegirVigencia = (elegida: string) => {
    const opcion = vigencia.options.find(o => o.value === elegida);
    if (opcion) update({ duracionValor: opcion.duracionValor, duracionUnidad: opcion.duracionUnidad });
  };
  return <fieldset disabled={disabled} className="space-y-4 rounded-lg border p-4">
    <legend className="px-1 text-sm font-semibold">Tarifa de renovacion</legend>
    <div className="flex items-center gap-2"><Checkbox id={id + '-habilitada'} checked={value.habilitada} onCheckedChange={checked => update({ habilitada: checked === true })} /><Label htmlFor={id + '-habilitada'}>Habilitar un precio para pagos posteriores</Label></div>
    <p className="text-xs text-muted-foreground">El primer pago usa el precio inicial. La renovacion conserva la membresia y su referido; amplia la vigencia cuando se aprueba el pago. Utiliza la misma moneda y los medios de pago del plan.</p>
    <p className="text-xs font-medium">Es una sola parametrización para todos los planes y tenants: al guardarla desde cualquiera se actualiza la misma.</p>
    {value.habilitada && <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor={id + '-precio'}>Precio de renovacion *</Label><Input id={id + '-precio'} type="number" min="0.01" step="0.01" value={value.precioMembresia} onChange={event => update({ precioMembresia: event.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor={id + '-periodo'}>Tipo de pago *</Label><Select value={tipos.value} onValueChange={tipoPagos => onChange(seleccionarTipoPagoRenovacion(value, tipoPagos, tiposPago))}><SelectTrigger id={id + '-periodo'}><SelectValue placeholder="Seleccionar tipo de pago" /></SelectTrigger><SelectContent>{tipos.options.map(tipo => <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>)}</SelectContent></Select></div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={id + '-vigencia'}>Vigencia de la renovacion *</Label>
          <GovernedButton actionId="membership.validity.open" type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={onParametrizarVigencias}><Plus className="mr-1 h-3 w-3" /> Parametrizar</GovernedButton>
        </div>
        <Select value={vigencia.value} onValueChange={elegirVigencia}><SelectTrigger id={id + '-vigencia'}><SelectValue placeholder="Seleccionar vigencia del catálogo" /></SelectTrigger><SelectContent>{vigencia.options.map(opcion => <SelectItem key={opcion.value} value={opcion.value}>{opcion.label}</SelectItem>)}</SelectContent></Select>
        {!vigencia.options.length && <p className="text-xs text-muted-foreground">El catálogo no tiene vigencias con tiempo. Agrégalas con «Parametrizar».</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor={id + '-vigencia-enlace'}>Vigencia del enlace de renovacion *</Label>
        <Select value={value.vigenciaEnlaceId} onValueChange={vigenciaEnlaceId => update({ vigenciaEnlaceId })}>
          <SelectTrigger id={id + '-vigencia-enlace'}><SelectValue placeholder="Seleccionar vigencia del catálogo" /></SelectTrigger>
          <SelectContent>
            {value.vigenciaEnlaceId && !vigencias.some(v => String(v.id) === value.vigenciaEnlaceId) && <SelectItem value={value.vigenciaEnlaceId}>Vigencia guardada</SelectItem>}
            {vigencias.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.nombre} · {v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{value.vigenciaEnlaceId ? 'Cuenta desde que se genera el enlace.' : 'Sin elegirla, la renovación reutiliza el enlace de invitación y puede salir vencido.'}</p>
      </div>
      <div className="space-y-2"><Label htmlFor={id + '-regla'}>Regla contable de renovacion</Label><Select value={contables.value || '__none__'} onValueChange={reglaContableCodigo => update({ reglaContableCodigo: reglaContableCodigo === '__none__' ? '' : reglaContableCodigo })}><SelectTrigger id={id + '-regla'}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__none__">Sin regla contable</SelectItem>{contables.options.map(regla => <SelectItem key={regla.value} value={regla.value}>{regla.label}</SelectItem>)}</SelectContent></Select></div>
      <div className="flex items-center gap-2"><Checkbox id={id + '-comisiones'} checked={value.generaComisiones} onCheckedChange={checked => update({ generaComisiones: checked === true })} /><Label htmlFor={id + '-comisiones'}>Generar comisiones sobre el valor pagado en la renovacion</Label></div>
    </>}
  </fieldset>;
}
