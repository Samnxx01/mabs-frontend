import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Sección de catálogo base del tenant (CatalogoSecuenciaNvlDialog); solo pinta con el ctx que le entrega `useParametrizacionCatologTenant`. */
export function CatalogoSecuenciaNvlDialog({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const { canManageGlobalNvlState, validarRegistroSecuenciaIndividual, handleUpdateSequenceConfig, handleDeactivateSequenceConfig, handleDeleteSequenceConfig, nvlSequenceModalOpen, setNvlSequenceModalOpen, nvlSequenceState, nvlSequenceActionId, sequenceRowRefreshing } = ctx;
  return (
      <Dialog open={nvlSequenceModalOpen} onOpenChange={setNvlSequenceModalOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Validar secuencia de NVL registrados</DialogTitle>
            <DialogDescription>
              Coleccion{' '}
              <code className="rounded bg-muted px-1">generacionglobalnvlrolesconfigs</code>{' '}
              : expande cada registro para ver el vinculo con el nivel global padre. Cada alta por POST en el nivel global crea tambien una fila de parametrizacion (secuencia) en la misma operacion atomicamente.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="border-slate-200 bg-muted">
                <CardHeader className="pb-2">
                  <CardDescription>Contador actual</CardDescription>
                  <CardTitle className="text-2xl">{nvlSequenceState?.current ?? 0}</CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-destructive/20 bg-destructive/10">
                <CardHeader className="pb-2">
                  <CardDescription>Proxima secuencia</CardDescription>
                  <CardTitle className="text-2xl text-destructive">{nvlSequenceState?.next ?? 1}</CardTitle>
                </CardHeader>
              </Card>
              <Card className="border-slate-200 bg-card">
                <CardHeader className="pb-2">
                  <CardDescription>Registros relacionados</CardDescription>
                  <CardTitle className="text-2xl">{nvlSequenceState?.totalRegistros ?? 0}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <div className="rounded-lg border border-slate-200 bg-card p-4">
              <p className="text-sm font-medium text-foreground">Registros individuales (parametrizacion por NVL)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Abre cada acordeon para revisar datos del nivel padre, validar ese registro contra el API y administrar securityPlatform / estado.
              </p>
              <div className="mt-3">
                {nvlSequenceState?.registros?.length ? (
                  <Accordion type="multiple" className="w-full divide-y rounded-lg border border-slate-100">
                    {nvlSequenceState.registros.map((item, idx) => {
                      const cfgId = String(item?.iud || item?._id || `idx-${idx}`);
                      const accordionValue = `${cfgId}-${Number(item?.secuencia ?? idx)}`;
                      const parentId = String(item?.nvlGeneracionGlobal || '').trim();
                      const validandoEste = Boolean(parentId) && sequenceRowRefreshing === parentId;
                      const padreHueco = Boolean(item?.nivelPadreFaltante);
                      return (
                        <AccordionItem key={`nvl-seq-${accordionValue}`} value={accordionValue} className="border-0 px-2">
                          <AccordionTrigger className="py-3 text-sm hover:no-underline [&[data-state=open]]:pb-2">
                            <span className="flex flex-wrap items-center gap-2 text-left">
                              <Badge variant="outline" className="bg-card shrink-0">
                                Sec. config {Number(item?.secuencia ?? 0)}
                              </Badge>
                              <Badge variant="outline" className="bg-card shrink-0">
                                NVL {String(item?.nvl ?? '?')}
                              </Badge>
                              <Badge variant={item?.estado === false ? 'secondary' : 'outline'} className="bg-card shrink-0">
                                {item?.estado === false ? 'Config inactiva' : 'Config activa'}
                              </Badge>
                              {padreHueco ? (
                                <Badge variant="destructive" className="shrink-0">Padre NVL sin datos enlazados</Badge>
                              ) : null}
                              <span className="truncate text-xs font-mono text-muted-foreground">
                                {String(item?.generation_tenant ?? '') || '—'}
                              </span>
                            </span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-4 rounded-lg border border-slate-100 bg-muted p-4">
                              <div className="space-y-2 text-xs text-muted-foreground">
                                <p>
                                  <span className="font-semibold text-foreground">ID parametrizacion: </span>
                                  <code className="rounded bg-card px-1">{cfgId}</code>
                                </p>
                                <p>
                                  <span className="font-semibold text-foreground">ID nivel global padre: </span>
                                  <code className="rounded bg-card px-1">{parentId || '—'}</code>
                                </p>
                                <p className="text-sm font-medium text-foreground">
                                  {String(item?.nombre ?? '') || 'Sin nombre visible'}
                                </p>
                                <p>{String(item?.descripcion ?? '') || 'Sin descripcion del nivel padre'}</p>
                                <Badge variant={item?.securityPlatform ? 'default' : 'secondary'} className="w-fit">
                                  Acceso libre (securityPlatform): {item?.securityPlatform ? 'true' : 'false'}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  className="gap-1"
                                  disabled={!parentId || validandoEste}
                                  onClick={() => void validarRegistroSecuenciaIndividual(parentId)}
                                >
                                  {validandoEste ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                  Validar este registro (GET parametrizacion)
                                </Button>
                                {canManageGlobalNvlState ? (
                                  <>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="gap-1"
                                      onClick={() => void handleUpdateSequenceConfig(item)}
                                      disabled={nvlSequenceActionId === String(item?.iud || item?._id || '')}
                                    >
                                      {nvlSequenceActionId === String(item?.iud || item?._id || '') ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Pencil className="h-3.5 w-3.5" />
                                      )}
                                      Toggle acceso libre
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="gap-1"
                                      onClick={() => void handleDeactivateSequenceConfig(item)}
                                      disabled={
                                        nvlSequenceActionId === String(item?.iud || item?._id || '') || item?.estado === false
                                      }
                                    >
                                      Desactivar
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="gap-1 text-destructive"
                                      onClick={() => void handleDeleteSequenceConfig(item)}
                                      disabled={nvlSequenceActionId === String(item?.iud || item?._id || '')}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                      Eliminar
                                    </Button>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                ) : (
                  <Badge variant="outline" className="w-fit bg-card">No hay registros asociados a la secuencia todavia</Badge>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setNvlSequenceModalOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
