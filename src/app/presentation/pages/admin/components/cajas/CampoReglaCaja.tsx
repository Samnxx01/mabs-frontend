import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { CampoRegla, ValorRegla } from '@/app/services/cajasParametrizacionService';
import SeleccionMultiple from './SeleccionMultiple';

type Props = { campo: CampoRegla; valor: ValorRegla; roles: string[]; disabled?: boolean; onChange: (valor: ValorRegla) => void };

/** Control de una regla según el tipo que declara el catálogo del backend. */
export default function CampoReglaCaja({ campo, valor, roles, disabled, onChange }: Props) {
  const lista = Array.isArray(valor) ? valor : [];
  const ancho = campo.tipo === 'multiopcion' || campo.tipo === 'roles' ? 'md:col-span-2' : '';
  return (
    <div className={`space-y-1 ${ancho}`}>
      {campo.tipo === 'booleano' ? (
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={valor === true} disabled={disabled} onCheckedChange={onChange} />
          {campo.etiqueta}
        </label>
      ) : <Label>{campo.etiqueta}</Label>}
      {campo.tipo === 'dinero' || campo.tipo === 'numero' ? (
        <Input
          type="number" min={0} step={campo.tipo === 'numero' ? 1 : 'any'} placeholder="Sin límite"
          value={valor === null ? '' : String(valor)} disabled={disabled} aria-label={campo.etiqueta}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
      ) : null}
      {campo.tipo === 'opcion' ? (
        <Select value={String(valor)} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger aria-label={campo.etiqueta}><SelectValue /></SelectTrigger>
          <SelectContent>
            {campo.opciones?.map((o) => <SelectItem key={o.codigo} value={o.codigo}>{o.etiqueta}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : null}
      {campo.tipo === 'multiopcion' ? (
        <SeleccionMultiple opciones={(campo.opciones ?? []).map((o) => ({ id: o.codigo, nombre: o.etiqueta }))} seleccion={lista} disabled={disabled} onChange={onChange} />
      ) : null}
      {campo.tipo === 'roles' ? (
        <SeleccionMultiple opciones={roles.map((r) => ({ id: r, nombre: r }))} seleccion={lista} disabled={disabled} onChange={onChange} vacio="No hay roles en los usuarios del tenant." />
      ) : null}
      {campo.ayuda ? <p className="text-xs text-muted-foreground">{campo.ayuda}</p> : null}
    </div>
  );
}
