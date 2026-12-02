import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  pagina: number; tamanoPagina: number; total: number; filas: number; cargando: boolean;
  onPaginaChange: (pagina: number) => void;
  onTamanoChange: (tamano: number) => void;
  /** Nombre en plural de lo listado (por defecto «pedidos»); el control se reutiliza en otras tablas. */
  etiqueta?: string;
}

export default function PedidosPagination({ pagina, tamanoPagina, total, filas, cargando, onPaginaChange, onTamanoChange, etiqueta = 'pedidos' }: Props): React.ReactElement {
  const paginas = Math.max(1, Math.ceil(total / tamanoPagina));
  const inicio = total > 0 && filas > 0 ? (pagina - 1) * tamanoPagina + 1 : 0;
  const fin = filas > 0 ? Math.min(total, (pagina - 1) * tamanoPagina + filas) : 0;
  return (
    <nav aria-label={etiqueta === 'pedidos' ? 'Paginacion de pedidos aprobados' : 'Paginacion de ' + etiqueta} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm">
      <p className="text-muted-foreground" aria-live="polite">{cargando ? <Precarga variante="linea" mensaje={'Cargando ' + etiqueta} /> : 'Mostrando ' + inicio + '–' + fin + ' de ' + total + ' ' + etiqueta}</p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2" htmlFor={etiqueta + '-filas-por-pagina'}>
          Filas por pagina
          <select id={etiqueta + '-filas-por-pagina'} className="h-9 rounded-md border border-input bg-background px-2 text-foreground"
            value={tamanoPagina} disabled={cargando} onChange={event => onTamanoChange(Number(event.target.value))}>
            {[10, 25, 50, 100].map(tamano => <option key={tamano} value={tamano}>{tamano}</option>)}
          </select>
        </label>
        <span>Pagina {pagina} de {paginas}</span>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="icon" aria-label="Primera pagina" disabled={cargando || pagina <= 1} onClick={() => onPaginaChange(1)}><ChevronsLeft className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Pagina anterior" disabled={cargando || pagina <= 1} onClick={() => onPaginaChange(pagina - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Pagina siguiente" disabled={cargando || pagina >= paginas} onClick={() => onPaginaChange(pagina + 1)}><ChevronRight className="h-4 w-4" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Ultima pagina" disabled={cargando || pagina >= paginas} onClick={() => onPaginaChange(paginas)}><ChevronsRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </nav>
  );
}
