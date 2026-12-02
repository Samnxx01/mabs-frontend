import { Button } from '@/components/ui/button';
import { GestionRutasRowLinks } from './GestionRutasRowLinks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronDown, ChevronRight, Loader2, X } from 'lucide-react';
import { GestionRutasToolbarParametrizacion } from '@/app/presentation/pages/admin/components/GestionRutasToolbarParametrizacion';
import { ParameterizedToolbarActionBar, resolveRouteRowAllowedIds } from '@/app/presentation/actions';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'resolveRouteId' | 'resolveNodeTypeId' | 'resolveTableParentId' | 'getRouteType' | 'getRouteNameById' | 'getAccessTypeCodesFromRoute' | 'isPublicAccessRoute' | 'isPrivateAccessRoute' | 'isHybridAccessRoute' | 'isVisibilityConfigurableRoute' | 'resolveCanManageBaja' | 'resolveCanEditRoute' | 'resolveCanToggleRouteStatus' | 'resolveCanTogglePublicStatus' | 'resolveCanTogglePrivateStatus' | 'routesScopeSummary' | 'tableRows' | 'toggleTableNode' | 'handleToggleStatus' | 'handleTogglePublicStatus' | 'handleTogglePrivateStatus' | 'routeRowActionCatalog' | 'toolbarPresetOptions' | 'formRowActionIds' | 'canNavigateList' | 'tenantToolbarDraft' | 'effectiveToolbarDraft' | 'toolbarParametrizedIds' | 'gestionRutasToolbarCatalog' | 'routes' | 'nodeTypes' | 'loading' | 'setToolbarDraft' | 'expandedTableNodes' | 'nameFilter' | 'setNameFilter' | 'componentFilter' | 'setComponentFilter' | 'nodeTypeFilter' | 'setNodeTypeFilter' | 'syncingCounterJerarquia'>;

/** Sección de la pantalla Gestión de Rutas (GestionRutasPanel); solo pinta con el estado que le entrega `useGestionRutas`. */
export function GestionRutasPanel({ resolveRouteId, resolveNodeTypeId, resolveTableParentId, getRouteType, getRouteNameById, getAccessTypeCodesFromRoute, isPublicAccessRoute, isPrivateAccessRoute, isHybridAccessRoute, isVisibilityConfigurableRoute, resolveCanManageBaja, resolveCanEditRoute, resolveCanToggleRouteStatus, resolveCanTogglePublicStatus, resolveCanTogglePrivateStatus, routesScopeSummary, tableRows, toggleTableNode, handleToggleStatus, handleTogglePublicStatus, handleTogglePrivateStatus, routeRowActionCatalog, toolbarPresetOptions, formRowActionIds, canNavigateList, tenantToolbarDraft, effectiveToolbarDraft, toolbarParametrizedIds, gestionRutasToolbarCatalog, routes, nodeTypes, loading, setToolbarDraft, expandedTableNodes, nameFilter, setNameFilter, componentFilter, setComponentFilter, nodeTypeFilter, setNodeTypeFilter, syncingCounterJerarquia }: Props) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle className="text-2xl">Gestion de Rutas</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Parametriza suite, modulo y formulario de forma jerarquica y dinamica
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
          <GestionRutasToolbarParametrizacion
            catalog={gestionRutasToolbarCatalog}
            value={effectiveToolbarDraft}
            tenantValue={tenantToolbarDraft}
            presets={toolbarPresetOptions}
            onChange={setToolbarDraft}
          />
          <ParameterizedToolbarActionBar
            catalog={gestionRutasToolbarCatalog}
            parametrizedIds={toolbarParametrizedIds}
            context={{ loading: loading || syncingCounterJerarquia }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
          <Input
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Filtrar por nombre, path o componente..."
            className="max-w-sm"
          />
          <Select value={nodeTypeFilter} onValueChange={setNodeTypeFilter}>
            <SelectTrigger className="w-full md:w-[220px]">
              <SelectValue placeholder="Filtrar por tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los tipos</SelectItem>
              {nodeTypes
                .filter((type) => type.estado !== false)
                .map((type) => {
                  const typeLabel = String(type.nombre || type.codigo || '').trim();
                  const typeValue = resolveNodeTypeId(type);
                  if (!typeValue) return null;
                  return (
                    <SelectItem key={typeValue} value={typeValue}>
                      {typeLabel}
                    </SelectItem>
                  );
                })}
            </SelectContent>
          </Select>
        </div>
        {routesScopeSummary && (
          <p className="mb-4 text-xs text-muted-foreground">
            {routesScopeSummary}
          </p>
        )}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !canNavigateList ? (
          <div className="text-center py-12 text-muted-foreground space-y-2">
            <p>Este formulario no tiene accion GET parametrizada.</p>
            <p className="text-sm">Solicita permiso de consulta para tu rol y tenant.</p>
          </div>
        ) : routes.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No routes found</p>
          </div>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Acceso</TableHead>
                  <TableHead>Padre</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead className="min-w-[220px] py-2">
                    <div className="space-y-2">
                      <span>Componente Efectivo</span>
                      <div className="flex items-center gap-1">
                        <Input value={componentFilter} onChange={(e) => setComponentFilter(e.target.value)}
                          placeholder="Filtrar componente..." aria-label="Filtrar por componente efectivo"
                          className="h-8 text-xs" />
                        {componentFilter && <Button type="button" variant="ghost" size="sm"
                          onClick={() => setComponentFilter('')} aria-label="Limpiar filtro de componente" className="h-8 px-2"><X className="h-3 w-3" /></Button>}
                      </div>
                    </div>
                  </TableHead>
                  <TableHead>Layout</TableHead>
                  <TableHead>Publico</TableHead>
                  <TableHead>Privado</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="text-center text-muted-foreground">
                      No hay rutas que coincidan con los filtros aplicados.
                    </TableCell>
                  </TableRow>
                ) : (
                  tableRows.map(({ node: route, depth, hasChildren }) => (
                    <TableRow key={resolveRouteId(route)}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2" style={{ paddingLeft: `${depth * 14}px` }}>
                          {hasChildren ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => toggleTableNode(resolveRouteId(route))}
                            >
                              {expandedTableNodes[resolveRouteId(route)] !== false ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>
                          ) : (
                            <span className="inline-block h-6 w-6" />
                          )}
                          <span>{route.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{getRouteType(route)}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const codes = getAccessTypeCodesFromRoute(route);
                            if (codes.length === 0) return <Badge variant="outline">-</Badge>;
                            if (isHybridAccessRoute(route)) {
                              return <Badge variant="outline">HYBRID</Badge>;
                            }
                            return codes.map((code) => (
                              <Badge key={`${resolveRouteId(route)}-${code}`} variant="outline">
                                {code}
                              </Badge>
                            ));
                          })()}
                        </div>
                      </TableCell>

                      <TableCell>{getRouteNameById(resolveTableParentId(route))}</TableCell>
                      <TableCell>
                        <code className="px-2 py-1 bg-muted rounded text-xs">{route.path}</code>
                      </TableCell>
                      <TableCell>{route.component || '-'}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{route.layout}</Badge>
                      </TableCell>
                      <TableCell>
                        {isVisibilityConfigurableRoute(route) ? (
                          <div className="flex flex-col items-start gap-1">
                            <Switch
                              checked={route.mostrarEnNavbarPublico === true}
                              disabled={!resolveCanTogglePublicStatus(route)}
                              onCheckedChange={() => void handleTogglePublicStatus(route)}
                            />
                            {route.mostrarEnNavbarPublico === true ? (
                              <span className="text-[10px] text-muted-foreground">Navbar activo</span>
                            ) : !isPublicAccessRoute(route) ? (
                              <span className="text-[10px] text-muted-foreground">Sin PUBLIC</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isVisibilityConfigurableRoute(route) ? (
                          <div className="flex flex-col items-start gap-1">
                            <Switch
                              checked={route.mostrarEnSidebar === true}
                              disabled={!resolveCanTogglePrivateStatus(route)}
                              onCheckedChange={() => void handleTogglePrivateStatus(route)}
                            />
                            {route.mostrarEnSidebar === true ? (
                              <span className="text-[10px] text-muted-foreground">Sidebar activo</span>
                            ) : !isPrivateAccessRoute(route) ? (
                              <span className="text-[10px] text-muted-foreground">Sin PRIVATE</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={route.estadoRuta}
                          disabled={!resolveCanToggleRouteStatus(route)}
                          onCheckedChange={() => void handleToggleStatus(route)}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                        <GestionRutasRowLinks route={route} routes={routes} catalog={routeRowActionCatalog}
                          allowedIds={resolveRouteRowAllowedIds(route, {
                            canEdit: resolveCanEditRoute,
                            canManageBaja: resolveCanManageBaja,
                            parametrizedIds: formRowActionIds.length > 0 ? formRowActionIds : undefined,
                          })} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
