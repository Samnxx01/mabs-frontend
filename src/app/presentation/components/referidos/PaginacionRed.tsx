import { Button } from '@/components/ui/button';

type Props = { pagina: number; paginas: number; total: number; limite: number; nombre: string;
  cambiarPagina: (pagina: number) => void; cambiarLimite?: (limite: number) => void; disabled?: boolean };
export default function PaginacionRed({ pagina, paginas, total, limite, nombre, cambiarPagina, cambiarLimite, disabled }: Props) {
  if (!total) return null;
  return <nav aria-label={`Paginación de ${nombre}`} className="flex flex-wrap items-center justify-between gap-3 text-xs">
    <span aria-live="polite">{nombre}: {(pagina - 1) * limite + 1}-{Math.min(pagina * limite, total)} de {total}</span>
    <div className="flex flex-wrap items-center gap-2">
      {cambiarLimite && <label className="flex items-center gap-2">Por página
        <select aria-label={`${nombre} por página`} className="rounded-md border bg-background px-2 py-1" value={limite}
          disabled={disabled} onChange={event => cambiarLimite(Number(event.target.value))}>
          {[10, 20, 50].map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>}
      <Button type="button" size="sm" variant="outline" disabled={disabled || pagina <= 1} onClick={() => cambiarPagina(pagina - 1)}>Anterior</Button>
      <span>Página {pagina} de {paginas}</span>
      <Button type="button" size="sm" variant="outline" disabled={disabled || pagina >= paginas} onClick={() => cambiarPagina(pagina + 1)}>Siguiente</Button>
    </div>
  </nav>;
}
