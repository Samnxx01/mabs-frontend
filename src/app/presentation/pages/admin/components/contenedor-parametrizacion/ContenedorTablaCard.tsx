import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronRight, Database, DatabaseZap, FolderOpen, Globe, Layers, Loader2, Pencil, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react';
import { MIGRATION_BADGE } from '../../hooks/contenedorParametrizacionTipos';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorTablaCard); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorTablaCard({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { configPorContenedor, abrirEditarContenedor, handleToggleEstado, abrirConfigDb, handleMigrar, contenedores, cargandoContenedores, migrando } = estado;
  return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-primary" />
            Contenedores
            {contenedores.length > 0 && (
              <Badge className="ml-1 bg-primary/10 text-primary border-0">{contenedores.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {cargandoContenedores ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Cargando…
            </div>
          ) : contenedores.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-muted-foreground">
              <Layers className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm">Sin contenedores. Crea el primero.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[34%]">Nombre / Ruta</TableHead>
                  <TableHead>Dominio API</TableHead>
                  <TableHead>Conexión BD</TableHead>
                  <TableHead className="text-center">Nivel</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contenedores.map((c) => {
                  const cfg = configPorContenedor.get(c.iud);
                  const migBadge = cfg ? MIGRATION_BADGE[cfg.migrationStatus] : null;

                  return (
                    <TableRow key={c.iud} className={!c.estado ? 'opacity-50' : ''}>

                      {/* Nombre con indentación */}
                      <TableCell>
                        <div className="flex items-center gap-1" style={{ paddingLeft: `${(c.nivel - 1) * 18}px` }}>
                          {c.nivel > 1 && <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
                          <div>
                            <p className="font-medium text-foreground">{c.nombre}</p>
                            {c.slug && <p className="text-xs text-muted-foreground">/{c.slug}</p>}
                          </div>
                        </div>
                      </TableCell>

                      {/* Dominio */}
                      <TableCell>
                        {c.apisDominios ? (
                          <div className="flex items-center gap-1 text-sm text-foreground">
                            <Globe className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                            <span className="truncate max-w-[140px]">{c.apisDominios.dominio}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      {/* Conexión BD */}
                      <TableCell>
                        {cfg ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1 text-sm text-foreground">
                              <Database className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                              <span className="font-mono text-xs truncate max-w-[120px]">{cfg.dbName}</span>
                            </div>
                            {migBadge && (
                              <span className={`inline-flex text-xs px-1.5 py-0.5 rounded font-medium ${migBadge.cls}`}>
                                {migBadge.label}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-warning font-medium">Sin conexión</span>
                        )}
                      </TableCell>

                      {/* Nivel */}
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs">
                          N{c.nivel} · {c.secuenciaJerarquica}
                        </Badge>
                      </TableCell>

                      {/* Estado */}
                      <TableCell className="text-center">
                        <Badge className={c.estado
                          ? 'bg-success/10 text-success border-0'
                          : 'bg-destructive/10 text-destructive border-0'}>
                          {c.estado ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>

                      {/* Acciones */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Migrar schemas (solo si ya tiene config y la migración no está completa) */}
                          {cfg && cfg.migrationStatus !== 'completada' && (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Migrar schemas"
                              onClick={() => handleMigrar(cfg)}
                              disabled={migrando === cfg.iud}
                            >
                              {migrando === cfg.iud
                                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                : <ShieldCheck className="w-3.5 h-3.5 text-info" />}
                            </Button>
                          )}

                          {/* Config BD */}
                          <Button
                            size="icon"
                            variant="ghost"
                            title={cfg ? 'Editar conexión BD' : 'Configurar conexión BD'}
                            onClick={() => abrirConfigDb(c)}
                          >
                            <DatabaseZap className={`w-3.5 h-3.5 ${cfg ? 'text-success' : 'text-warning'}`} />
                          </Button>

                          {/* Editar contenedor */}
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Editar contenedor"
                            onClick={() => abrirEditarContenedor(c)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>

                          {/* Toggle estado */}
                          <Button
                            size="icon"
                            variant="ghost"
                            title={c.estado ? 'Desactivar' : 'Activar'}
                            onClick={() => handleToggleEstado(c)}
                          >
                            {c.estado
                              ? <ToggleRight className="w-4 h-4 text-success" />
                              : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>
  );
}
