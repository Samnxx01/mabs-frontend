import React from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { type PipelineBComisionRegistro } from '@/app/services/pipelineBComisionService';
import { formatMoney } from '../hooks/dashboardPipelineBComisionTipos';

/** Modal con la red padre → rama y los vouchers de una comisión. Solo presentación. */
export default function PipelineBVoucherDetalleModal({ voucherDetalle, onCerrar }: {
  voucherDetalle: PipelineBComisionRegistro | null; onCerrar: () => void;
}): React.ReactElement {
  return (
    <AlertDialog
      open={voucherDetalle !== null}
      onOpenChange={(open) => {
        if (!open) onCerrar();
      }}
    >
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-info/10">
            <GitBranch className="h-6 w-6 text-foreground" />
          </AlertDialogMedia>
          <AlertDialogTitle className="text-lg font-semibold text-foreground">
            Voucher {voucherDetalle?.referenciaPersonalizada || 'sin referencia'} · red de distribución
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4 text-left text-sm text-foreground">
              <div className="flex flex-wrap gap-4 rounded-lg border border-slate-200 bg-muted/40 px-3 py-2 text-xs">
                <span>Comprador: <strong className="text-foreground">{voucherDetalle?.comprador?.correo || '—'}</strong></span>
                <span>Base: <strong className="text-foreground">{formatMoney(voucherDetalle?.montoBase ?? 0)}</strong></span>
                <span>Comisión: <strong className="text-foreground">{formatMoney(voucherDetalle?.montoComisionTotal ?? 0)}</strong></span>
                <span>Estado: <strong className="text-foreground">{voucherDetalle?.estado || '—'}</strong></span>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/70">Red padre → rama</p>
                {voucherDetalle?.cadenaReferidos?.length ? (
                  <div className="space-y-1.5">
                    {voucherDetalle.cadenaReferidos.map((nodo) => (
                      <div key={`red-${nodo.orden}`} className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className="w-24 justify-center text-[10px]">
                          {nodo.rol === 'comprador' ? 'Comprador' : `Gen ${nodo.gen}`}
                        </Badge>
                        <ArrowRight className="h-3 w-3 shrink-0 text-foreground" />
                        <span className="truncate text-foreground/85">{nodo.correo || nodo.userId || '—'}</span>
                        {nodo.bypassMembresia ? (
                          <Badge variant="outline" className="text-[10px]">Bypass</Badge>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs">Sin cadena de referidos registrada.</p>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/70">Vouchers por generación</p>
                {voucherDetalle?.vouchersArbol?.length ? (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Gen</TableHead>
                          <TableHead className="text-xs">Beneficiario</TableHead>
                          <TableHead className="text-right text-xs">%</TableHead>
                          <TableHead className="text-right text-xs">Base</TableHead>
                          <TableHead className="text-right text-xs">Ganado</TableHead>
                          <TableHead className="text-xs">Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {voucherDetalle.vouchersArbol.map((voucher) => (
                          <TableRow key={`voucher-${voucher.gen}-${voucher.sponsorUserId || ''}`}>
                            <TableCell className="text-xs font-medium">Gen {voucher.gen}</TableCell>
                            <TableCell className="max-w-[180px] truncate text-xs">{voucher.sponsorCorreo || voucher.sponsorUserId || '—'}</TableCell>
                            <TableCell className="text-right text-xs">{voucher.percent}%</TableCell>
                            <TableCell className="text-right text-xs">{formatMoney(voucher.montoBaseComision)}</TableCell>
                            <TableCell className="text-right text-xs font-semibold text-foreground">{formatMoney(voucher.montoGanado)}</TableCell>
                            <TableCell className="text-xs">
                              {voucher.materializado ? (
                                <Badge className="bg-success/10 text-foreground">Materializado</Badge>
                              ) : (
                                <Badge className="bg-warning/10 text-foreground">Potencial</Badge>
                              )}
                              {voucher.contadorComisiId ? (
                                <div className="mt-1 font-mono text-[10px] text-foreground">{voucher.contadorComisiId}</div>
                              ) : null}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-xs">Aún no hay vouchers materializados para esta comisión.</p>
                )}
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cerrar</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
