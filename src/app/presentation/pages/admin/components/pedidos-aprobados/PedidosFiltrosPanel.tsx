import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { formatCOP, formatFecha } from '../../hooks/pedidosAprobadosCarritoTipos';
import type { PedidosAprobadosCarritoEstado } from '@/app/presentation/pages/admin/hooks/usePedidosAprobadosCarrito';

type Props = Pick<PedidosAprobadosCarritoEstado, 'procesos' | 'procesosResumen' | 'procesosLoading'>;

/** Sección de Pedidos aprobados (PedidosFiltrosPanel); solo pinta con el estado que le entrega `usePedidosAprobadosCarrito`. */
export function PedidosFiltrosPanel({ procesos, procesosResumen, procesosLoading }: Props) {
  return (
      <section className="mb-6 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Procesos de compra en curso</h2>
            <p className="text-xs text-muted-foreground">Actividad de los últimos 30 minutos, actualizada mediante Socket.IO.</p>
          </div>
          <Badge variant="outline">{procesos.length} en seguimiento</Badge>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['Públicos', procesosResumen.publicos],
            ['Autenticados', procesosResumen.autenticados],
            ['En pago', procesosResumen.enPago],
            ['Abandonados', procesosResumen.abandonados],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-md border border-border bg-muted/30 px-3 py-2">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-lg font-semibold">{value}</div>
            </div>
          ))}
        </div>
        {procesosLoading ? (
          <div className="py-6 text-center text-sm text-muted-foreground"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Cargando procesos…</div>
        ) : procesos.length === 0 ? (
          <div className="rounded-md border border-dashed border-border py-6 text-center text-sm text-muted-foreground">No hay carritos activos recientemente.</div>
        ) : (
          <div className="max-h-80 space-y-2 overflow-auto pr-1">
            {procesos.map((proceso) => {
              const pasos = [
                ['Carrito', proceso.pasos.carrito],
                ['Datos', proceso.pasos.datosCliente],
                ['Pago', proceso.pasos.pago],
                ['Aprobado', proceso.pasos.aprobado],
              ] as const;
              return (
                <article key={proceso.id} className="rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={proceso.tipoUsuario === 'AUTENTICADO' ? 'default' : 'secondary'}>
                          {proceso.tipoUsuario === 'AUTENTICADO' ? 'Autenticado' : 'Público'}
                        </Badge>
                        <span className="font-medium">{proceso.usuario}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{proceso.referencia}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
                        {pasos.map(([nombre, completado], index) => (
                          <React.Fragment key={nombre}>
                            <span className={completado ? 'rounded-full bg-emerald-100 px-2 py-1 text-emerald-800' : 'rounded-full bg-muted px-2 py-1 text-muted-foreground'}>
                              {nombre} {completado ? '✓' : '○'}
                            </span>
                            {index < pasos.length - 1 ? <span className="text-muted-foreground">→</span> : null}
                          </React.Fragment>
                        ))}
                      </div>
                      {proceso.tercero && (
                        <div className="mt-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground">
                          <span className="font-semibold">Tercero: {proceso.tercero.nombre || 'Sin nombre'}</span>
                          <span className="ml-2 text-muted-foreground">
                            {proceso.tercero.tipoDocumento} {proceso.tercero.numeroDocumento}
                            {proceso.tercero.email ? ` · ${proceso.tercero.email}` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-right text-xs">
                      <div className="font-semibold">{formatCOP(proceso.total)}</div>
                      <div>{proceso.cantidadUnidades} unidad(es)</div>
                      <div className="text-muted-foreground">Actividad: {formatFecha(proceso.ultimaActividad)}</div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
  );
}
