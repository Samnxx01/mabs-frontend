import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2 } from 'lucide-react';
import type { FieldSpec } from '../../parametrizacionCatologTenantDatos';
import { COMPONENTES_CAMPO } from './registroComponentes';

const TIPOS = ['text', 'id', 'json', 'textarea', 'boolean', 'number'];
const BANDERAS: Array<[keyof FieldSpec, string]> = [
  ['required', 'Obligatorio'], ['pathParam', 'Va en la ruta'], ['header', 'Va en cabecera'],
  ['readOnly', 'Solo lectura'], ['requierePermiso', 'Solo super admin'],
];

/** Lista desplegable nativa con los colores de la paleta. */
export function Opciones({ label, value, opciones, vacio, onChange, disabled }: {
  label: string; value: string | undefined; opciones: Array<string | [string, string]>; vacio?: string;
  onChange: (v: string) => void; disabled?: boolean;
}): React.ReactElement {
  return (
    <label className="grid gap-1">
      <Label>{label}</Label>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map((o) => {
          const [valor, texto] = Array.isArray(o) ? o : [o, o];
          return <option key={valor} value={valor}>{texto}</option>;
        })}
      </select>
    </label>
  );
}

export function Texto({ label, value, onChange, disabled, type = 'text' }: {
  label: string; value: string | number | undefined; onChange: (v: string) => void; disabled?: boolean; type?: string;
}): React.ReactElement {
  return (
    <label className="grid gap-1">
      <Label>{label}</Label>
      <Input type={type} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Editor de los campos del formulario de un endpoint. */
export function EditorCampos({ fields, onChange }: {
  fields: FieldSpec[]; onChange: (fields: FieldSpec[]) => void;
}): React.ReactElement {
  const cambiar = (i: number, cambios: Partial<FieldSpec>) =>
    onChange(fields.map((f, j) => (j === i ? { ...f, ...cambios } : f)));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Campos del formulario</span>
        <Button type="button" size="sm" variant="outline" className="gap-1"
          onClick={() => onChange([...fields, { name: '', label: '', type: 'text' }])}>
          <Plus className="h-3.5 w-3.5" />
          Agregar campo
        </Button>
      </div>
      {fields.map((field, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-border bg-background p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Texto label="Nombre técnico" value={field.name} onChange={(v) => cambiar(i, { name: v })} />
            <Texto label="Etiqueta" value={field.label} onChange={(v) => cambiar(i, { label: v })} />
            <Opciones label="Tipo" value={field.type} opciones={TIPOS} onChange={(v) => cambiar(i, { type: v as FieldSpec['type'] })} />
            <Opciones label="Componente" value={field.componente ?? ''} vacio="Según el tipo"
              opciones={Object.keys(COMPONENTES_CAMPO)} onChange={(v) => cambiar(i, { componente: v })} />
            <Texto label="Texto de ejemplo" value={field.placeholder} onChange={(v) => cambiar(i, { placeholder: v })} />
            <Texto label="Ayuda" value={field.hint} onChange={(v) => cambiar(i, { hint: v })} />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {BANDERAS.map(([clave, texto]) => (
              <label key={clave} className="flex items-center gap-1">
                <input type="checkbox" checked={Boolean(field[clave])} onChange={(e) => cambiar(i, { [clave]: e.target.checked })} />
                {texto}
              </label>
            ))}
            <Button type="button" size="sm" variant="ghost" className="ml-auto gap-1"
              onClick={() => onChange(fields.filter((_, j) => j !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
              Quitar
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
