/**
 * Documentos soporte emitidos del tenant, paginados (Anterior / Siguiente y tamaño de página). Solo presentación: los
 * datos y la paginación vienen de `useDocumentosSoporte`.
 * EN: Paginated list of issued support documents (presentation only).
 */
import { Button } from '@/components/ui/button';
import { BannerError, CampoSelect, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { etiquetaEstadoSoporte } from '@/app/utils/documentoSoporte';
import type { TamanoPaginaSoporte, useDocumentosSoporte } from '@/app/hooks/facturacion/useDocumentosSoporte';

const TAMANOS = [10, 20, 50].map((n) => ({ valor: String(n), etiqueta: String(n) }));

export default function ListaDocumentosSoporte({ lista }: { lista: ReturnType<typeof useDocumentosSoporte> }): React.ReactElement {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-sm font-semibold">Documentos emitidos</h2>
        <div className="w-32">
          <CampoSelect etiqueta="Por página" valor={String(lista.limite)} vacio="" opciones={TAMANOS} onCambio={(v) => lista.cambiarLimite(Number(v) as TamanoPaginaSoporte)} />
        </div>
      </div>
      <BannerError mensaje={lista.error} onReintentar={lista.recargar} />
      {lista.cargando ? <SkeletonFilas filas={3} /> : null}
      {!lista.cargando && !lista.error && lista.datos.length === 0 ? <p className="text-sm text-muted-foreground">Aún no hay documentos soporte.</p> : null}
      {!lista.cargando && lista.datos.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-border"><th className="py-1">Número</th><th>Fecha</th><th>Vendedor</th><th>Total</th><th>Estado DIAN</th></tr></thead>
            <tbody>
              {lista.datos.map((d) => (
                <tr key={d.id} className="border-b border-border">
                  <td className="py-1 font-medium">{d.numero}</td>
                  <td>{d.fecha}</td>
                  <td>{d.vendedor.nombre} · {d.vendedor.nit}</td>
                  <td>$ {d.totales.total.toLocaleString('es-CO')}</td>
                  <td title={d.mensaje ?? undefined}>{etiquetaEstadoSoporte(d.estado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="flex items-center justify-end gap-2 text-sm">
        <Button type="button" size="sm" variant="outline" onClick={lista.anterior} disabled={lista.cargando || lista.page <= 1}>Anterior</Button>
        <span>Página {lista.page}</span>
        <Button type="button" size="sm" variant="outline" onClick={lista.siguiente} disabled={lista.cargando || !lista.hayMas}>Siguiente</Button>
      </div>
    </section>
  );
}
