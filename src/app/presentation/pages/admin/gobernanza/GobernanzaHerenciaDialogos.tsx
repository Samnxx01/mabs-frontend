import type { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { Button } from "@/components/ui/button";
import { Dialog,DialogContent,DialogHeader,DialogTitle } from "@/components/ui/dialog";

/** Dialogos de detalle y conciliacion de herencia; consumen el estado existente sin nuevas consultas. */
export function GobernanzaHerenciaDialogos({ estado }: { estado: Pick<ReturnType<typeof useParametrosGobernanza>, 'tenantGlobales' | 'vistas' | 'acciones' | 'herenciaDetalle' | 'setHerenciaDetalle' | 'reglasHerenciaSyncReport' | 'setReglasHerenciaSyncReport'> }) {
  const { herenciaDetalle, setHerenciaDetalle, reglasHerenciaSyncReport, setReglasHerenciaSyncReport } = estado;
  return <><Dialog open={!!herenciaDetalle} onOpenChange={(open) => !open && setHerenciaDetalle(null)}>
        <DialogContent className="max-h-[92vh] overflow-hidden p-0 sm:max-w-5xl">
          <DialogHeader className="border-b border-border px-6 py-4 pr-12">
            <DialogTitle className="text-base text-foreground">Detalle de herencias por usuario/tenant</DialogTitle>
          </DialogHeader>
          {herenciaDetalle ? (<div className="max-h-[calc(92vh-72px)] space-y-3 overflow-auto px-6 py-5 text-xs">
              <div className="grid gap-2 md:grid-cols-3">
                <div className="rounded border border-border bg-muted/50 p-2">Usuario: <span className="font-semibold">{String(herenciaDetalle?.usuario || herenciaDetalle?.usuarioId || '-')}</span></div>
                <div className="rounded border border-border bg-muted/50 p-2">Total herencias: <span className="font-semibold">{Number(herenciaDetalle?.totalHerencias || herenciaDetalle?.total || 0)}</span></div>
                <div className="rounded border border-border bg-muted/50 p-2">Tenant globales: <span className="font-semibold">{Array.isArray(herenciaDetalle?.tenantGlobales) ? herenciaDetalle.tenantGlobales.length : 0}</span></div>
              </div>

              <div className="overflow-auto rounded-lg border border-border bg-card">
                <table className="w-full min-w-[980px] text-left text-xs">
                  <thead className="bg-muted text-foreground">
                    <tr>
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">TenantGlobal</th>
                      <th className="px-3 py-2">TenantCorporativo</th>
                      <th className="px-3 py-2">Rol</th>
                      <th className="px-3 py-2">Vista(s)</th>
                      <th className="px-3 py-2">Nodo/Formulario</th>
                      <th className="px-3 py-2">Acciones (populate)</th>
                      <th className="px-3 py-2">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Array.isArray(herenciaDetalle?.items) ? herenciaDetalle.items : []).map((row, idx: number) => (<tr key={String(row?._id || row?.iud || idx)} className="border-t border-border/80">
                        <td className="px-3 py-2 font-mono">{String(row?._id || row?.iud || '-')}</td>
                        <td className="px-3 py-2">{String(leerProp(row, 'tenantGlobal', '_id') || row?.tenantGlobal || '-')}</td>
                        <td className="px-3 py-2">{String(leerProp(row, 'tenantCorporativo', '_id') || row?.tenantCorporativo || '-')}</td>
                        <td className="px-3 py-2">{String(leerProp(row, 'rolId', 'rol') || leerProp(row, 'rolId', '_id') || row?.rolId || '-')}</td>
                        <td className="px-3 py-2">
                          {comoLista(row?.vistas).length
                    ? comoLista(row?.vistas).map((v) => String(leerProp(v, 'name') || leerProp(v, 'path') || leerProp(v, '_id') || '-')).join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">
                          {comoLista(row?.vistas).length
                    ? comoLista(row?.vistas)
                        .map((v) => {
                        const nodo = String(leerProp(v, 'tipoNodo') || '').trim();
                        const form = String(leerProp(v, 'formulariosConfig') || '').trim();
                        if (nodo && form)
                            return `${nodo}/${form}`;
                        return nodo || form || '-';
                    })
                        .join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">
                          {comoLista(row?.acciones).length
                    ? comoLista(row?.acciones).map((a) => String(leerProp(a, 'etiquetas') || leerProp(a, 'method') || leerProp(a, '_id') || '-')).join(', ')
                    : '-'}
                        </td>
                        <td className="px-3 py-2">{String(row?.fechaAsignacion || row?.createdAt || '-')}</td>
                      </tr>))}
                  </tbody>
                </table>
              </div>
            </div>) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!reglasHerenciaSyncReport} onOpenChange={(open) => !open && setReglasHerenciaSyncReport(null)}>
        <DialogContent className="max-h-[92vh] overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-base">Sincronización reglas y herencia</DialogTitle>
          </DialogHeader>
          {reglasHerenciaSyncReport ? (<div className="max-h-[76vh] space-y-3 overflow-auto pr-1">
              {reglasHerenciaSyncReport.reglaSeleccionada ? (<div className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
                  <p className="font-semibold text-foreground">Regla/herencia validada del tenant seleccionado</p>
                  <p className="break-words text-muted-foreground">{reglasHerenciaSyncReport.reglaSeleccionada.nombre}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div><span className="font-medium">Fuente:</span> {reglasHerenciaSyncReport.reglaSeleccionada.fuente}</div>
                    <div><span className="font-medium">Vistas:</span> {reglasHerenciaSyncReport.reglaSeleccionada.vistasAntes} → {reglasHerenciaSyncReport.reglaSeleccionada.vistasDespues}</div>
                    <div><span className="font-medium">Acciones:</span> {reglasHerenciaSyncReport.reglaSeleccionada.accionesAntes} → {reglasHerenciaSyncReport.reglaSeleccionada.accionesDespues}</div>
                  </div>
                </div>) : null}
              <ul className="list-inside list-disc space-y-2 text-xs text-muted-foreground">
                {reglasHerenciaSyncReport.lineas.map((line, i) => (<li key={i}>{line}</li>))}
              </ul>
              {reglasHerenciaSyncReport.cambios.length ? (<div className="max-h-[52vh] overflow-auto rounded-md border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-background">
                      <tr>
                        <th className="px-2 py-2">Nombre / ruta</th>
                        <th className="px-2 py-2">Tipo</th>
                        <th className="px-2 py-2">Antes</th>
                        <th className="px-2 py-2">Después</th>
                        <th className="px-2 py-2">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reglasHerenciaSyncReport.cambios.map((cambio, index: number) => (<tr key={`${cambio?.rutaId || index}`} className="border-t border-border align-top">
                          <td className="px-2 py-2">
                            <div className="font-medium text-foreground">{String(cambio?.nombre || '-')}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">{String(cambio?.path || '-')}</div>
                          </td>
                          <td className="px-2 py-2">{String(cambio?.tipo || 'RUTA')}</td>
                          <td className="px-2 py-2">{cambio?.antes?.asociada ? 'Asociada' : 'No asociada'}</td>
                          <td className="px-2 py-2">{cambio?.despues?.asociada ? 'Asociada' : 'Sin cambio'}</td>
                          <td className="px-2 py-2">{String(cambio?.resultado || '-')}</td>
                        </tr>))}
                    </tbody>
                  </table>
                </div>) : (<p className="rounded-md border border-border p-3 text-xs text-muted-foreground">
                  No se detectaron rutas nuevas para asociar.
                </p>)}
              <div className="rounded-md border border-border p-3 text-xs">
                <p className="mb-2 font-semibold text-foreground">
                  Nuevas rutas/herencias disponibles para parametrizar ({reglasHerenciaSyncReport.nuevasParametrizables?.length || 0})
                </p>
                {reglasHerenciaSyncReport.nuevasParametrizables?.length ? (<ul className="max-h-44 space-y-2 overflow-auto">
                    {reglasHerenciaSyncReport.nuevasParametrizables.map((item, index: number) => (<li key={`${item?.rutaId || item?.path || index}`} className="rounded border border-border bg-muted/30 p-2">
                        <div className="font-medium text-foreground">{String(item?.nombre || item?.path || 'Ruta sin nombre')}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">{String(item?.path || '-')}</div>
                        <div className="mt-1 text-muted-foreground">Tipo: {String(item?.tipo || 'RUTA')} · Resultado: {String(item?.resultado || 'Pendiente de parametrizar')}</div>
                      </li>))}
                  </ul>) : (<p className="text-muted-foreground">La regla seleccionada ya está alineada; no hay nuevas rutas para parametrizar.</p>)}
              </div>
            </div>) : null}
          <div className="flex justify-end pt-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setReglasHerenciaSyncReport(null)}>
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog></>;
}
