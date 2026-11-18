import { useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getComponentLabel } from '@/app/router/componentRegistry';

interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  componentes: string[];
  disabled?: boolean;
}

const normalizar = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Selector de componente con buscador: filtra por nombre o por la etiqueta («Checkout de productos», etc.). */
export default function ComponenteSelect({ id, value, onChange, componentes, disabled = false }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const filtrados = useMemo(() => {
    const termino = normalizar(busqueda.trim());
    if (!termino) return componentes;
    return componentes.filter((nombre) => normalizar(`${nombre} ${getComponentLabel(nombre)}`).includes(termino));
  }, [componentes, busqueda]);

  const elegir = (nombre: string): void => {
    onChange(nombre);
    setAbierto(false);
  };

  return (
    <Popover open={abierto} onOpenChange={(valor) => { setAbierto(valor); if (!valor) setBusqueda(''); }}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          role="combobox"
          aria-expanded={abierto}
          className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className={value ? 'truncate' : 'truncate text-muted-foreground'}>
            {value ? getComponentLabel(value) : 'Selecciona un componente'}
          </span>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-2">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar componente…"
            aria-label="Buscar componente"
            className="pl-8"
          />
        </div>
        <ul role="listbox" className="max-h-64 space-y-0.5 overflow-y-auto">
          {value ? (
            <li>
              <button type="button" onClick={() => elegir('')} className="w-full rounded-sm px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent">
                Quitar selección
              </button>
            </li>
          ) : null}
          {filtrados.map((nombre) => (
            <li key={nombre}>
              <button
                type="button"
                role="option"
                aria-selected={nombre === value}
                onClick={() => elegir(nombre)}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
              >
                <Check className={`h-4 w-4 shrink-0 ${nombre === value ? 'opacity-100' : 'opacity-0'}`} />
                <span className="truncate">{getComponentLabel(nombre)}</span>
              </button>
            </li>
          ))}
          {!filtrados.length ? <li className="px-2 py-3 text-center text-xs text-muted-foreground">Sin resultados para «{busqueda}».</li> : null}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
