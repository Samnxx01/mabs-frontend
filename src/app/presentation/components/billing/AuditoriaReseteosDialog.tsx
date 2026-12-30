/**
 * Diálogo de la auditoría general de reseteos de secuencias de venta, filtrable por tipo y paginado.
 * Muestra por registro: fecha, tipo, ciclo cerrado, quién reseteó (solo nombre), en qué número iba, emisiones
 * archivadas, origen (individual o «resetear todos») y ambiente DIAN si es factura electrónica.
 * El estado y las peticiones viven en `useAuditoriaReseteos`; este componente solo pinta.
 * EN: Presentational dialog of the reset audit (filter by type, pagination).
 */
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuditoriaReseteos } from '@/app/hooks/billing/useAuditoriaReseteos';
import { ETIQUETA_AMBIENTE } from '@/app/utils/billing/estadoReseteoSecuencia';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_AUDITORIA_RESETEOS } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

interface Props {
  open: boolean;
  onOpenChange: (abierto: boolean) => void;
  /** Tipos de secuencia para el filtro (código y nombre). */
  tipos: Array<{ codigo: string; nombre: string }>;
}

export function AuditoriaReseteosDialog({ open, onOpenChange, tipos }: Props): React.ReactElement {
  const a = useAuditoriaReseteos(open);
  const items = a.pagina?.items ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-4xl flex-col overflow-hidden bg-card text-foreground">
        <DialogHeader>
          <DialogTitle>Auditoría de reseteos</DialogTitle>
          <DialogDescription>Cada reseteo de una secuencia de venta: quién, cuándo, en qué número iba y cuántas emisiones se archivaron.</DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-auditoria-reseteos" tema="auditoría de reseteos" bloques={AYUDA_AUDITORIA_RESETEOS} />
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor="auditoria-reseteos-tipo" className="font-medium">Tipo</label>
          <select
            id="auditoria-reseteos-tipo"
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
            value={a.codigo}
            onChange={(e) => a.filtrarPorTipo(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            {tipos.map((t) => <option key={t.codigo} value={t.codigo}>{t.nombre} ({t.codigo})</option>)}
          </select>
          <Button size="sm" variant="outline" onClick={a.recargar} disabled={a.cargando}>Actualizar</Button>
          <span className="ml-auto text-xs text-muted-foreground">{a.pagina ? `${a.pagina.total} reseteos` : ''}</span>
        </div>
        <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border">
          {a.error ? <p className="p-3 text-sm text-destructive">{a.error}</p> : null}
          {!a.error && a.cargando && !a.pagina ? <p className="p-3 text-sm text-muted-foreground">Cargando auditoría…</p> : null}
          {!a.error && a.pagina && items.length === 0 ? <p className="p-3 text-sm text-muted-foreground">No hay reseteos registrados{a.codigo ? ' para este tipo' : ''}.</p> : null}
          {items.length ? (
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted text-left">
                <tr>
                  <th className="px-2 py-2">Fecha</th><th className="px-2 py-2">Tipo</th><th className="px-2 py-2 text-right">Ciclo</th>
                  <th className="px-2 py-2">Por</th><th className="px-2 py-2 text-right">Iba en</th><th className="px-2 py-2 text-right">Archivadas</th>
                  <th className="px-2 py-2">Origen</th><th className="px-2 py-2">Ambiente DIAN</th>
                </tr>
              </thead>
              <tbody>
                {items.map((h) => (
                  <tr key={`${h.codigo}-${h.ciclo}`} className="border-t border-border">
                    <td className="px-2 py-1.5">{h.fecha ? formatearFechaHoraColombia(h.fecha) : '—'}</td>
                    <td className="px-2 py-1.5">{h.nombreTipo} <span className="font-mono text-muted-foreground">{h.codigo}</span></td>
                    <td className="px-2 py-1.5 text-right font-mono">{h.ciclo}</td>
                    <td className="px-2 py-1.5">{h.usuario}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{h.contadorAnterior}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{h.archivadas}</td>
                    <td className="px-2 py-1.5">{h.origen === 'LOTE' ? 'Resetear todos' : 'Individual'}</td>
                    <td className="px-2 py-1.5">{h.ambiente ? ETIQUETA_AMBIENTE[h.ambiente] : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
        {a.pagina && a.pagina.paginas > 1 ? (
          <div className="flex items-center justify-end gap-2 text-sm">
            <Button size="sm" variant="outline" disabled={a.cargando || a.page <= 1} onClick={() => a.irAPagina(a.page - 1)}>Anterior</Button>
            <span>Página {a.pagina.page} de {a.pagina.paginas}</span>
            <Button size="sm" variant="outline" disabled={a.cargando || a.page >= a.pagina.paginas} onClick={() => a.irAPagina(a.page + 1)}>Siguiente</Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
