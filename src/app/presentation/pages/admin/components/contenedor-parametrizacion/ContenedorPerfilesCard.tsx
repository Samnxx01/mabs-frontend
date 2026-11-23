import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Layers, Loader2 } from 'lucide-react';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorPerfilesCard); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorPerfilesCard({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { perfilesConContenedores, handleTenantChange, cargandoVisibles } = estado;
  return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            Perfiles corporativos
            {perfilesConContenedores.length > 0 && (
              <Badge className="ml-1 bg-primary/10 text-primary border-0">{perfilesConContenedores.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {cargandoVisibles ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Cargando…
            </div>
          ) : perfilesConContenedores.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-muted-foreground">
              <Layers className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm">Sin perfiles corporativos registrados.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">Perfil corporativo</TableHead>
                    <TableHead>Tenant</TableHead>
                    <TableHead>Contenedores</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {perfilesConContenedores.map((p) => (
                    <TableRow key={p.corporativoId}>
                      <TableCell>
                        <p className="font-medium text-foreground">{p.razonSocial}</p>
                        {p.nit && <p className="text-xs text-muted-foreground">{p.nit}</p>}
                      </TableCell>
                      <TableCell>
                        {p.tenantGlobalId ? (
                          <Badge variant="outline" className="text-success border-success/20 bg-success/10">
                            Vinculado
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-warning border-warning/20 bg-warning/10">
                            Sin tenant
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {p.contenedoresDelPerfil.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Sin contenedores</span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {p.contenedoresDelPerfil.map((c) => (
                              <Badge
                                key={c.iud}
                                variant="outline"
                                className={`text-xs ${c.estado ? '' : 'opacity-50'}`}
                                title={c.displayLabel || c.nombre}
                              >
                                {c.nombre}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.tenantGlobalId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleTenantChange(p.tenantGlobalId)}
                          >
                            Ver
                          </Button>
                        )}
                      </TableCell>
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
