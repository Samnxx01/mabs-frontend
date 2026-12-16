import React, { useState } from 'react';
import RechazarComisionButton from './components/RechazarComisionButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { type PipelineBProductoAgregado, type PipelineBProductoConfigurado, type PipelineBComisionLineaProducto, type PipelineBComisionRegistro } from '@/app/services/pipelineBComisionService';
import { formatMoney, formatPesos, formatDate } from './hooks/dashboardPipelineBComisionTipos';

/** Tipos, utilidades y piezas auxiliares de DashboardPipelineBComision, separados del componente. */
export const estadoBadge = (estado: string): React.ReactNode => {
    const normalized = String(estado || '').toLowerCase();
    if (normalized === 'procesada') {
        return <Badge className="bg-success/10 text-foreground hover:bg-success/10">Procesada</Badge>;
    }
    if (normalized === 'pendiente') {
        return <Badge className="bg-warning/10 text-foreground hover:bg-warning/10">Pendiente</Badge>;
    }
    return <Badge variant="outline">{estado || '—'}</Badge>;
};

export const reglaBadge = (producto: PipelineBProductoAgregado | null | undefined): React.ReactNode => {
    if (!producto?.reglaCodigo) {
        return <Badge variant="outline">Sin regla</Badge>;
    }
    return (
        <Badge className="bg-info/10 text-foreground hover:bg-info/10">
            {producto.reglaCodigo}
            {producto.reglaValor != null ? ` · ${producto.reglaValor}%` : ''}
        </Badge>
    );
};

export const TablaProductosConfigurados = ({ filas }: { filas: PipelineBProductoConfigurado[] }): React.ReactElement => {
    const [sku, setSku] = useState('');
    const [pagina, setPagina] = useState(1);
    const pageSize = 25;
    const filtro = sku.trim().toLowerCase();
    const registros = filas.filter((producto) => !filtro || String(producto.sku || '').toLowerCase().includes(filtro))
        .flatMap((producto) => producto.reglasVentas.map((regla, index) => ({ producto, regla, index })));
    const totalPaginas = Math.max(1, Math.ceil(registros.length / pageSize));
    const paginaActual = Math.min(pagina, totalPaginas);
    const visibles = registros.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);
    return (
        <div className="space-y-4 text-foreground">
            <div className="space-y-2">
                <Label htmlFor="productos-regla-sku">Filtrar por SKU</Label>
                <Input id="productos-regla-sku" value={sku} placeholder="Buscar SKU"
                    onChange={(event) => { setSku(event.target.value); setPagina(1); }} />
            </div>
        <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Producto</TableHead><TableHead>SKU</TableHead><TableHead>Regla de venta</TableHead>
                        <TableHead className="text-right">Porcentaje</TableHead><TableHead className="text-right">Precio</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {visibles.map(({ producto, regla, index }) => (
                        <TableRow key={`${producto.relacionId}-${regla.codigo}-${index}`}>
                            <TableCell><div className="font-medium">{producto.nombre || '—'}</div><div className="text-xs text-foreground">{producto.tipo || '—'}</div></TableCell>
                            <TableCell>{producto.sku || '—'}</TableCell>
                            <TableCell><Badge className="bg-info/10 text-foreground hover:bg-info/10">{regla.codigo}</Badge></TableCell>
                            <TableCell className="text-right font-semibold text-foreground">{regla.porcentaje != null ? `${regla.porcentaje}%` : 'Sin porcentaje'}</TableCell>
                            <TableCell className="text-right">{formatPesos(producto.precio, producto.moneda)}</TableCell>
                        </TableRow>
                    ))}
                    {!visibles.length && <TableRow><TableCell colSpan={5} className="p-8 text-center text-foreground">
                        {filtro ? 'No hay productos que coincidan con el SKU.' : 'No hay productoVentaRelaciones activas con reglas de venta parametrizadas.'}
                    </TableCell></TableRow>}
                </TableBody>
            </Table>
        </div>
            <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span>{registros.length} registro(s) | 25 por página | Página {paginaActual} de {totalPaginas}</span>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={paginaActual <= 1} onClick={() => setPagina(paginaActual - 1)}>Anterior</Button>
                    <Button type="button" variant="outline" size="sm" disabled={paginaActual >= totalPaginas} onClick={() => setPagina(paginaActual + 1)}>Siguiente</Button>
                </div>
            </div>
        </div>
    );
};

export const TablaLineasSinRegla = ({ filas }: { filas: PipelineBComisionLineaProducto[] }): React.ReactElement => {
    const pageSize = 5;
    const [pagina, setPagina] = useState(1);
    const totalPaginas = Math.max(1, Math.ceil(filas.length / pageSize));
    const paginaActual = Math.min(pagina, totalPaginas);
    const visibles = filas.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);

    if (!filas.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-foreground">
                No hay productos sin regla en ventas confirmadas del flujo.
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
                <Table className="min-w-[1100px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Producto</TableHead><TableHead>Referidor</TableHead><TableHead>Comprador</TableHead>
                            <TableHead>Venta</TableHead><TableHead className="text-right">Valor</TableHead>
                            <TableHead>Fecha</TableHead><TableHead>Motivo</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {visibles.map((linea, index) => (
                            <TableRow key={`${linea.ventaReferenciaId || 'venta'}-${linea.productoId}-${index}`}>
                                <TableCell><div className="font-medium">{linea.nombre || '—'}</div><div className="text-xs text-foreground">{linea.sku || 'Sin SKU'}</div></TableCell>
                                <TableCell><div>{linea.generadorVenta?.nombre || linea.generadorVenta?.correo || 'Sin referidor'}</div>{linea.generadorVenta?.nombre && linea.generadorVenta?.correo ? <div className="text-xs text-foreground">{linea.generadorVenta.correo}</div> : null}</TableCell>
                                <TableCell><div>{linea.terceroFacturado?.nombre || 'Sin comprador'}</div><div className="text-xs text-foreground">{linea.terceroFacturado?.correo || ''}</div>{linea.terceroFacturado?.documento ? <div className="text-xs text-foreground">{linea.terceroFacturado.tipoDocumento || 'Documento'} {linea.terceroFacturado.documento}</div> : null}</TableCell>
                                <TableCell><div className="font-medium">{linea.ventaReferencia || 'Pendiente'}</div><div className="font-mono text-xs text-foreground">{linea.referenciaPago || '—'}</div></TableCell>
                                <TableCell className="whitespace-nowrap text-right font-semibold">{formatPesos(linea.subtotalCobrado, linea.moneda)}</TableCell>
                                <TableCell className="whitespace-nowrap">{formatDate(linea.confirmadaEn || null)}</TableCell>
                                <TableCell className="max-w-64 text-xs text-foreground">{linea.motivoSinRegla || 'Sin regla aplicable'}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="text-foreground">{filas.length} registro(s) · Página {paginaActual} de {totalPaginas}</span>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={paginaActual <= 1} onClick={() => setPagina((prev) => Math.max(1, prev - 1))}>Anterior</Button>
                    <Button type="button" variant="outline" size="sm" disabled={paginaActual >= totalPaginas} onClick={() => setPagina((prev) => Math.min(totalPaginas, prev + 1))}>Siguiente</Button>
                </div>
            </div>
        </div>
    );
};

export const TablaTrazabilidadVentasComission = ({ filas, aprobandoId, onAprobar, onRechazar }: {
    filas: PipelineBComisionRegistro[];
    aprobandoId: string | null;
    onAprobar: (row: PipelineBComisionRegistro) => void;
    onRechazar: (row: PipelineBComisionRegistro, motivo: string) => Promise<boolean>;
}): React.ReactElement => {
    if (!filas.length) return <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-foreground">No hay documentos ventasComission para Pipeline B.</div>;
    return (
        <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
            <Table className="min-w-[1050px]">
                <TableHeader><TableRow><TableHead>Venta / pago</TableHead><TableHead>Comprador</TableHead><TableHead>Referidor y rama</TableHead><TableHead className="text-right">Base</TableHead><TableHead className="text-right">Distribuido</TableHead><TableHead>Distribución por nivel</TableHead><TableHead>Estado / fecha</TableHead><TableHead>Aprobación</TableHead></TableRow></TableHeader>
                <TableBody>{filas.map((row) => (
                    <TableRow key={row.id}>
                        <TableCell className="align-top"><div className="font-medium">{row.referenciaPersonalizada || 'Sin referencia'}</div><div className="font-mono text-xs text-foreground">{row.id}</div></TableCell>
                        <TableCell className="max-w-[180px] align-top"><div className="truncate">{row.comprador?.correo || 'Sin comprador'}</div></TableCell>
                        <TableCell className="min-w-[230px] align-top"><div className="mb-1 text-xs font-medium">Directo: {row.sponsor?.correo || 'Sin referidor'}</div><div className="space-y-1">{(row.cadenaReferidos || []).map((nodo) => <div key={`${row.id}-${nodo.orden}`} className="flex items-center gap-1.5 text-xs"><Badge variant="outline" className="text-[10px]">{nodo.rol === 'comprador' ? 'Comprador' : `Gen ${nodo.gen}`}</Badge><span className="max-w-[170px] truncate">{nodo.correo || nodo.userId || '—'}</span></div>)}</div></TableCell>
                        <TableCell className="whitespace-nowrap text-right align-top">{formatMoney(row.montoBase)}</TableCell>
                        <TableCell className="whitespace-nowrap text-right align-top font-semibold text-foreground">{formatMoney(row.montoComisionTotal)}</TableCell>
                        <TableCell className="min-w-[220px] align-top">{(row.vouchersArbol || []).length ? <div className="space-y-1 text-xs">{row.vouchersArbol?.map((voucher) => <div key={`${row.id}-${voucher.gen}-${voucher.sponsorUserId || ''}`}>Gen {voucher.gen} · {voucher.percent}% · {formatMoney(voucher.montoGanado)}<span className="text-foreground"> · {voucher.sponsorCorreo || 'Sin correo'}</span></div>)}</div> : <span className="text-xs text-foreground">Pendiente de distribución</span>}</TableCell>
                        <TableCell className="whitespace-nowrap align-top">{estadoBadge(row.estado)}<div className="mt-1 text-xs text-foreground">{formatDate(row.fecha)}</div></TableCell>
                        <TableCell className="min-w-[190px] align-top">
                            {row.aprobacion?.estado === 'RECHAZADA' ? (
                                <div className="space-y-1"><Badge variant="outline">Rechazada</Badge><p className="text-xs whitespace-normal">{row.aprobacion.motivo}</p><p className="text-xs">{formatDate(row.aprobacion.rechazadaEn ?? null)}</p></div>
                            ) : row.aprobacion?.estado === 'APROBADA' ? (
                                <div className="space-y-2"><Badge className="bg-success/10 text-foreground">Aprobada</Badge><div className="text-xs font-semibold">{formatMoney(row.aprobacion.comisionCalculada)}</div><Button variant="outline" size="sm" onClick={() => onAprobar(row)} disabled={aprobandoId === row.id}>{aprobandoId === row.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Recalcular Gen 1</Button></div>
                            ) : row.omisionCodigo === 'AUTORREFERENCIA' ? (
                                <div className="space-y-2"><Badge className="bg-warning/10 text-foreground">Requiere aprobación</Badge><Button size="sm" onClick={() => onAprobar(row)} disabled={aprobandoId === row.id}>{aprobandoId === row.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}Aprobar y calcular</Button></div>
                            ) : <span className="text-xs text-foreground">No aplica</span>}
                            {row.estado === 'pendiente' && !['APROBADA', 'RECHAZADA'].includes(row.aprobacion?.estado || '') &&
                              <div className="mt-2"><RechazarComisionButton disabled={Boolean(aprobandoId)} onConfirmar={motivo => onRechazar(row, motivo)} /></div>}
                        </TableCell>
                    </TableRow>
                ))}</TableBody>
            </Table>
        </div>
    );
};

export const TablaProductosAgregados = ({
    filas,
    conRegla,
}: {
    filas: PipelineBProductoAgregado[];
    conRegla: boolean;
}): React.ReactElement => {
    if (!filas.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-foreground">
                {conRegla
                    ? 'No hay productos con regla de comisión en ventas confirmadas del flujo.'
                    : 'No hay productos sin regla en ventas confirmadas del flujo.'}
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead>SKU</TableHead>
                        {conRegla ? <TableHead>Regla</TableHead> : <TableHead>Motivo</TableHead>}
                        <TableHead className="text-right">Unidades</TableHead>
                        <TableHead className="text-right">Cobrado</TableHead>
                        {conRegla ? (
                            <>
                                <TableHead className="text-right">Base comisión</TableHead>
                                <TableHead className="text-right">Comisión a pagar</TableHead>
                                <TableHead>Facturada a</TableHead>
                                <TableHead>Generada por</TableHead>
                            </>
                        ) : null}
                        <TableHead className="text-right">Ventas</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {filas.filter(Boolean).map((row, index) => (
                        <TableRow key={row?.productoId || `producto-${index}`}>
                            <TableCell>
                                <div className="font-medium text-foreground">{row?.nombre || '—'}</div>
                                <div className="text-xs text-foreground">{row?.tipo || '—'}</div>
                            </TableCell>
                            <TableCell className="text-foreground">{row?.sku || '—'}</TableCell>
                            <TableCell>
                                {conRegla ? (
                                    reglaBadge(row)
                                ) : (
                                    <span className="text-xs text-foreground">{row?.motivoSinRegla || 'Sin regla aplicable'}</span>
                                )}
                            </TableCell>
                            <TableCell className="text-right">{row?.cantidadUnidades ?? 0}</TableCell>
                            <TableCell className="text-right font-medium">{formatPesos(row?.montoCobradoTotal ?? 0)}</TableCell>
                            {conRegla ? (
                                <>
                                    <TableCell className="text-right">{formatPesos(row?.baseComisionableTotal ?? 0)}</TableCell>
                                    <TableCell className="text-right font-semibold text-foreground">
                                        {formatPesos(row?.comisionPotencialTotal ?? 0)}
                                    </TableCell>
                                    <TableCell>
                                        {row?.tercerosFacturados?.length ? (
                                            <div className="space-y-1 text-xs">
                                                {row.tercerosFacturados.map((tercero, terceroIndex) => (
                                                    <div key={tercero.id || tercero.documento || tercero.correo || terceroIndex}>
                                                        <div className="font-medium text-foreground">
                                                            {tercero.nombre || 'Tercero sin nombre'}
                                                        </div>
                                                        <div className="text-foreground">{tercero.correo || 'Sin correo'}</div>
                                                        {tercero.documento ? (
                                                            <div className="text-foreground">
                                                                {tercero.tipoDocumento || 'Documento'} {tercero.documento}
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-foreground">Sin tercero facturado</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {row?.generadoresVenta?.length ? (
                                            <div className="space-y-0.5 text-xs">
                                                {row.generadoresVenta.map((generador) => (
                                                    <div key={generador.id}>
                                                        <div className="font-medium text-foreground">
                                                            {generador.nombre || generador.correo || 'Tercero sin nombre'}
                                                        </div>
                                                        {generador.nombre && generador.correo ? (
                                                            <div className="text-foreground">{generador.correo}</div>
                                                        ) : null}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-foreground">Sin tercero atribuido</span>
                                        )}
                                    </TableCell>
                                </>
                            ) : null}
                            <TableCell className="text-right text-foreground">{row?.ventasReferencias?.length ?? 0}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
};
