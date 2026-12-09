import { Button } from '@/components/ui/button';
import type { EstadoAsientos } from '../hooks/useAsientosContables';
import { formatDate, money } from '../hooks/configComprobanteTipos';
import AsientosTabla from './AsientosTabla';
import TotalesPorBodega from './TotalesPorBodega';
import VisorAsientoModal from './VisorAsientoModal';
import { etiqueta } from './asientosUtils';
import { totalesDelPeriodo } from './totalesVisor';

const Total = ({ titulo, valor }: { titulo: string; valor: string }) => (
  <div className="rounded-md border border-border bg-card px-3 py-2">
    <div className="text-xs text-muted-foreground">{titulo}</div>
    <div className="text-sm font-semibold text-foreground">{valor}</div>
  </div>
);

/** Asientos del periodo: totales, pendientes de contabilizar, tabla paginada y visualizador. */
export default function AsientosPeriodoPanel({ estado }: { estado: EstadoAsientos }) {
  const { pagina } = estado;
  return (
    <div className="space-y-3">
      {estado.error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{estado.error}</div>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-4">
        {totalesDelPeriodo(estado.visor.totales, estado.vista === 'ingresos' ? 'ingresos' : 'asientos', pagina)
          .map((total) => <Total key={total.codigo} titulo={total.titulo} valor={total.valor} />)}
      </div>
      {pagina.pendientes.length ? (
        <div className="space-y-1 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
          {pagina.pendientes.map((pendiente) => (
            <div key={pendiente.id}>
              <span className="font-medium">{etiqueta(pendiente.estado)}</span>
              {` · ${etiqueta(pendiente.origen)} ${pendiente.documento || ''} · ${money(pendiente.total)} · ${formatDate(pendiente.fecha)}`}
              {pendiente.motivo ? <span className="text-muted-foreground"> · {pendiente.motivo}</span> : null}
            </div>
          ))}
        </div>
      ) : null}
      {estado.vista === 'asientos' ? <TotalesPorBodega filas={pagina.resumen.porBodega ?? []} /> : null}
      <AsientosTabla estado={estado} />
      <div className="flex items-center justify-end gap-2 text-sm">
        <span className="text-muted-foreground">Página {estado.page} de {estado.totalPaginas}</span>
        <Button type="button" variant="outline" size="sm" disabled={estado.loading || estado.page <= 1} onClick={() => estado.setPage(estado.page - 1)}>Anterior</Button>
        <Button type="button" variant="outline" size="sm" disabled={estado.loading || estado.page >= estado.totalPaginas} onClick={() => estado.setPage(estado.page + 1)}>Siguiente</Button>
      </div>
      <VisorAsientoModal asiento={estado.seleccionado} onClose={() => estado.setSeleccionado(null)} />
    </div>
  );
}
