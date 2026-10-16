import { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { TiempoSeguridad } from '@/app/services/seguridadAlertasService';
export const etiquetaTiempo = (t: TiempoSeguridad): string => t.cantidad + ' ' + (t.unidad === 'HORAS' ? (t.cantidad === 1 ? 'hora' : 'horas') : (t.cantidad === 1 ? 'minuto' : 'minutos'));
type Props = { id: string; value: string; opciones: TiempoSeguridad[]; onChange: (value: string) => void; disabled?: boolean; maximo?: number; permitirVacio?: boolean };
export default function SelectorTiempoSeguridad({ id, value, opciones, onChange, disabled, maximo = 1440, permitirVacio = true }: Props) {
  const [open, setOpen] = useState(false), [busqueda, setBusqueda] = useState('');
  const rows = opciones.filter((t) => t.minutos <= maximo);
  const actual = rows.find((t) => String(t.minutos) === value);
  const query = busqueda.trim().toLowerCase();
  const visibles = rows.filter((t) => (etiquetaTiempo(t) + ' ' + t.minutos + ' minutos ' + (t.minutos % 60 === 0 ? t.minutos / 60 + ' horas' : '')).includes(query));
  const elegir = (v: string) => { onChange(v); setOpen(false); setBusqueda(''); };
  return <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) setBusqueda(''); }}>
    <PopoverTrigger asChild><Button id={id} type="button" variant="outline" role="combobox" aria-label="Seleccionar tiempo" aria-expanded={open} aria-controls={id + '-opciones'} disabled={disabled} className="w-full justify-between font-normal"><span className="truncate">{actual ? etiquetaTiempo(actual) : value ? value + ' minutos (valor anterior)' : 'Seleccionar tiempo'}</span><ChevronsUpDown className="ml-2 h-4 w-4 shrink-0" /></Button></PopoverTrigger>
    <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64">
      <Input aria-label="Buscar tiempo por cantidad, minutos u horas" placeholder="Buscar: 5 minutos, 1 hora..." value={busqueda} onChange={(e) => setBusqueda(e.target.value.toLowerCase())} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); e.currentTarget.parentElement?.querySelector<HTMLButtonElement>('[role=option]')?.focus(); } }} />
      <div id={id + '-opciones'} role="listbox" aria-label="Tiempos parametrizados" className="max-h-56 space-y-1 overflow-y-auto" onKeyDown={(e) => { if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return; const nodes = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=option]')]; const i = nodes.indexOf(e.target as HTMLButtonElement); const n = e.key === 'Home' ? 0 : e.key === 'End' ? nodes.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length; e.preventDefault(); nodes[n]?.focus(); }}>
        {permitirVacio && !query && <button type="button" role="option" aria-selected={!value} className="w-full rounded px-2 py-2 text-left hover:bg-accent" onClick={() => elegir('')}>Sin parametrizar</button>}
        {!!value && !actual && !query && <button type="button" role="option" aria-selected className="w-full rounded px-2 py-2 text-left hover:bg-accent" onClick={() => elegir(value)}>{value} minutos (valor anterior)</button>}
        {visibles.map((t) => <button type="button" key={t.minutos} role="option" aria-selected={String(t.minutos) === value} className="flex w-full items-center justify-between gap-2 rounded px-2 py-2 text-left hover:bg-accent focus:bg-accent" onClick={() => elegir(String(t.minutos))}><span>{etiquetaTiempo(t)}{t.unidad === 'HORAS' ? ' (' + t.minutos + ' minutos)' : ''}</span>{String(t.minutos) === value && <Check className="h-4 w-4" />}</button>)}
        {!visibles.length && <p role="status" className="px-2 py-3 text-xs text-muted-foreground">{rows.length ? 'No hay coincidencias.' : 'No hay tiempos parametrizados para este campo. Usa Parametrizar tiempos.'}</p>}
      </div>
    </PopoverContent>
  </Popover>;
}
