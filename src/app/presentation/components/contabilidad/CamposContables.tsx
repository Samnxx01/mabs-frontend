import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { CampoVisible } from '@/app/services/contabilidad/contabilidadTipos';

/** Presentación reutilizable: renderiza valores/opciones ya preparados; los eventos se delegan al hook. */
export function CamposContables({ campos, cambiar, disabled = false }: { campos: CampoVisible[]; cambiar: (clave: string, valor: string | boolean) => void; disabled?: boolean }) {
  return <div className="grid gap-3 md:grid-cols-2">{campos.map((campo) => <Label key={campo.clave} className="space-y-2 text-sm">
    <span>{campo.etiqueta}</span>
    {campo.tipo === 'checkbox' ? <input type="checkbox" className="ml-3 h-4 w-4 accent-primary" checked={campo.valor as boolean} disabled={disabled} onChange={(e) => cambiar(campo.clave, e.target.checked)} />
      : campo.tipo === 'select' ? <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={campo.valor as string} required={campo.requerido} disabled={disabled} onChange={(e) => cambiar(campo.clave, e.target.value)}><option value="">Seleccione</option>{campo.opciones?.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}</select>
      : campo.tipo === 'textarea' ? <Textarea value={campo.valor as string} required={campo.requerido} disabled={disabled} onChange={(e) => cambiar(campo.clave, e.target.value)} />
      : <Input type={campo.tipo || 'text'} value={campo.valor as string} required={campo.requerido} disabled={disabled} onChange={(e) => cambiar(campo.clave, e.target.value)} />}
    {campo.ayuda ? <span className="block text-xs text-muted-foreground">{campo.ayuda}</span> : null}
  </Label>)}</div>;
}

export type ModeloFilasContables = { filas: { id: string; campos: CampoVisible[] }[]; agregar: () => void; eliminar: (indice: number) => void; cambiar: (i: number, c: string, v: string | boolean) => void };
/** Grilla de partidas/condiciones/valores; no valida ni modifica el significado de sus filas. */
export function FilasContables({ titulo, modelo, disabled = false }: { titulo: string; modelo: ModeloFilasContables; disabled?: boolean }) {
  return <section className="space-y-3 rounded-md border border-border p-3"><div className="flex items-center justify-between"><h4 className="font-medium">{titulo}</h4><Button type="button" variant="outline" size="sm" disabled={disabled} onClick={modelo.agregar}>Agregar</Button></div>
    {modelo.filas.map((fila, indice) => <div key={fila.id} className="space-y-2 rounded-md border border-border p-3"><CamposContables campos={fila.campos} disabled={disabled} cambiar={(c, v) => modelo.cambiar(indice, c, v)} /><Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => modelo.eliminar(indice)}>Quitar fila</Button></div>)}
  </section>;
}
