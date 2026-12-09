import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Props = { etiqueta: string; valor: string; opciones: { id: string; nombre: string }[]; onChange: (valor: string) => void };

/** Selector con etiqueta usado por autorizaciones y simulador. */
export default function SelectorSimple({ etiqueta, valor, opciones, onChange }: Props) {
  return (
    <div className="space-y-1">
      <Label>{etiqueta}</Label>
      <Select value={valor} onValueChange={onChange}>
        <SelectTrigger aria-label={etiqueta}><SelectValue placeholder="Selecciona" /></SelectTrigger>
        <SelectContent className="max-h-72">
          {opciones.map((o) => <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}
