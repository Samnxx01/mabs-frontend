/**
 * Tiquetes POS emitidos en el turno, paginados (Anterior / Siguiente y tamaño de página), con «Enviar a la DIAN» en los
 * tiquetes de envío manual pendientes o fallidos. Solo presentación: los datos vienen de `useDocumentosPos` y el envío
 * de `useEnvioDocumentoPos`.
 * EN: Paginated list of the shift's POS documents (presentation only).
 */
import { Button } from '@/components/ui/button';
import { BannerError, CampoSelect, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { etiquetaEstadoPos, puedeEnviarPos } from '@/app/utils/documentoPos';
import type { EnvioDocumentoPos } from '@/app/hooks/pos/useEnvioDocumentoPos';
import type { TamanoPaginaPos, useDocumentosPos } from '@/app/hooks/pos/useDocumentosPos';

const TAMANOS = [10, 20, 50].map((n) => ({ valor: String(n), etiqueta: String(n) }));

export default function ListaDocumentosPos({ lista, envio }: { lista: ReturnType<typeof useDocumentosPos>; envio: EnvioDocumentoPos }): React.ReactElement {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-sm font-semibold">Tiquetes POS del turno</h2>
        <div className="w-32">
          <CampoSelect etiqueta="Por página" valor={String(lista.limite)} vacio="" opciones={TAMANOS} onCambio={(v) => lista.cambiarLimite(Number(v) as TamanoPaginaPos)} />
        </div>
      </div>
      <BannerError mensaje={lista.error} onReintentar={lista.recargar} />
      {lista.cargando ? <SkeletonFilas filas={3} /> : null}
      {!lista.cargando && !lista.error && lista.datos.length === 0 ? <p className="text-sm text-muted-foreground">Aún no hay tiquetes POS en este turno.</p> : null}
      {!lista.cargando && lista.datos.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-border"><th className="py-1">#</th><th>Número</th><th>Hora</th><th>Cliente</th><th>Total</th><th>Estado DIAN</th><th /></tr></thead>
            <tbody>
              {lista.datos.map((d) => (
                <tr key={d.id} className="border-b border-border">
                  <td className="py-1">{d.consecutivoTurno ?? ''}</td>
                  <td className="font-medium">{d.numero}</td>
                  <td>{d.hora.slice(0, 8)}</td>
                  <td>{d.comprador?.nombre ?? 'Consumidor Final'}</td>
                  <td>$ {d.totales.total.toLocaleString('es-CO')}</td>
                  <td title={d.mensaje ?? undefined}>{etiquetaEstadoPos(d.estado)}</td>
                  <td className="text-right">
                    {puedeEnviarPos(d) ? (
                      <Button type="button" size="sm" variant="outline" disabled={envio.enviandoId !== null} onClick={() => void envio.enviar(d.id)}>
                        {envio.enviandoId === d.id ? 'Enviando…' : 'Enviar a la DIAN'}
                      </Button>
                    ) : null}
                  </td>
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
