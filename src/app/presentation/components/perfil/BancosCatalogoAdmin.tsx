import { useBancosCatalogoAdmin } from "@/app/hooks/publicas/useBancosCatalogoAdmin";
import Precarga from "@/app/presentation/components/common/Precarga";
import React from "react";
import { Database, RefreshCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


const TIPO_ENTIDAD_LABELS: Record<string, string> = {
    '1': 'Banco',
    '4': 'Compañía de financiamiento',
};


const tipoEntidadLabel = (tipoEntidad: string | null): string =>
    tipoEntidad ? (TIPO_ENTIDAD_LABELS[tipoEntidad] || `Tipo ${tipoEntidad}`) : 'Solo en Wompi';


interface BancosCatalogoAdminProps {
    token?: string;
}


export default function BancosCatalogoAdmin({ token }: BancosCatalogoAdminProps): React.ReactElement {
  const {
    bancos,
    loading,
    syncing,
    handleSync,
  } = useBancosCatalogoAdmin(token);


    return (
        <Card className="shadow-sm border-border bg-card">
            <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <CardTitle className="text-lg md:text-xl font-semibold flex items-center gap-2 text-foreground">
                        <Database className="h-5 w-5 text-primary" />
                        Catálogo de bancos de Colombia
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                        Catálogo único de bancos: entidades vigiladas de la Superintendencia Financiera de Colombia (Datos Abiertos) con su ID de Wompi cuando existe equivalencia. Es la misma lista del selector de «Cuenta Bancaria».
                    </p>
                </div>
                <Button onClick={handleSync} disabled={syncing}>
                    <RefreshCcw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Sincronizando...' : 'Actualizar fuente oficial'}
                </Button>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <Precarga variante="seccion" mensaje="Cargando catálogo" />
                ) : bancos.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
                        No hay bancos oficiales sincronizados todavía. Pulsa &quot;Actualizar fuente oficial&quot;.
                    </div>
                ) : (
                    <div className="rounded-xl border border-border overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Banco</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Código SFC</TableHead>
                                    <TableHead>NIT</TableHead>
                                    <TableHead>Ciudad</TableHead>
                                    <TableHead>ID Wompi</TableHead>
                                    <TableHead>Estado</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {bancos.map((banco) => (
                                    <TableRow key={banco.iud}>
                                        <TableCell className="font-medium">{banco.nombre}</TableCell>
                                        <TableCell>{tipoEntidadLabel(banco.tipoEntidad)}</TableCell>
                                        <TableCell>{banco.codigoEntidad || '-'}</TableCell>
                                        <TableCell>{banco.nit || '-'}</TableCell>
                                        <TableCell>{banco.ciudad || '-'}</TableCell>
                                        <TableCell className="font-mono text-xs">{banco.wompiBankId || 'Sin ID'}</TableCell>
                                        <TableCell>{banco.estado ? 'Activo' : 'Inactivo'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}