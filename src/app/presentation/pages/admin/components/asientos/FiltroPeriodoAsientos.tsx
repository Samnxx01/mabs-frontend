import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { EstadoAsientos } from '../hooks/useAsientosContables';
import { MESES } from './asientosUtils';

/** Parametrización del periodo (año y mes) y búsqueda por documento. */
export default function FiltroPeriodoAsientos({ estado }: { estado: EstadoAsientos }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label>Año</Label>
        <Select value={String(estado.anio)} onValueChange={(valor) => estado.cambiarAnio(Number(valor))}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            {estado.visor.anios.map((anio) => <SelectItem key={anio} value={String(anio)}>{anio}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Mes</Label>
        <Select value={String(estado.mes)} onValueChange={(valor) => estado.cambiarMes(Number(valor))}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent className="max-h-72">
            {estado.visor.permitirTodoElAnio ? <SelectItem value="0">Todo el año</SelectItem> : null}
            {MESES.map((nombre, indice) => <SelectItem key={nombre} value={String(indice + 1)}>{nombre}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <span className="pb-2 text-xs text-muted-foreground">Hora {estado.visor.zonaNombre}</span>
      {estado.vista !== 'comprobantes' ? (
        <form
          className="flex min-w-56 flex-1 items-end gap-2"
          onSubmit={(evento) => { evento.preventDefault(); estado.buscar(); }}
        >
          <Input
            value={estado.texto}
            onChange={(evento) => estado.setTexto(evento.target.value)}
            placeholder="Buscar por secuencia, documento o hash"
          />
          <Button type="submit" variant="outline"><Search className="h-4 w-4" />Buscar</Button>
        </form>
      ) : null}
    </div>
  );
}
