import { Checkbox } from '@/components/ui/checkbox';

type Props = {
  opciones: { id: string; nombre: string }[];
  seleccion: string[];
  onChange: (seleccion: string[]) => void;
  disabled?: boolean;
  vacio?: string;
};

/** Lista de casillas; los valores guardados que ya no están en las opciones se conservan visibles. */
export default function SeleccionMultiple({ opciones, seleccion, onChange, disabled, vacio = 'Sin opciones' }: Props) {
  const conocidas = new Set(opciones.map((o) => o.id));
  const todas = [...opciones, ...seleccion.filter((id) => !conocidas.has(id)).map((id) => ({ id, nombre: id }))];
  if (!todas.length) return <p className="text-xs text-muted-foreground">{vacio}</p>;
  return (
    <div className="grid max-h-36 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
      {todas.map((o) => (
        <label key={o.id} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={seleccion.includes(o.id)}
            disabled={disabled}
            onCheckedChange={(marcado) => onChange(marcado === true ? [...seleccion, o.id] : seleccion.filter((id) => id !== o.id))}
          />
          <span className="truncate">{o.nombre}</span>
        </label>
      ))}
    </div>
  );
}
