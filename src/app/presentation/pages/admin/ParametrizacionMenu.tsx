import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'react-toastify';
import { Globe, LayoutDashboard, Loader2, Pencil, Plus, RefreshCw, Save, Settings, SlidersHorizontal, Trash2, User } from 'lucide-react';
import { GobernanzaModuloSearchableSelect } from './gobernanza/GobernanzaModuloSearchableSelect';
import { RouteMenuTag } from '@/app/services/routesService';
import { describeTenantSuperAdminOption } from '@/app/services/tenantUsuariosService';
import { useParametrizacionMenu } from './hooks/useParametrizacionMenu';
import { ICON_OPTIONS } from './hooks/parametrizacionMenuTipos';

export default function ParametrizacionMenu() {
  const {
    actorScope,
    routeOptions,
    getAccessTypeCodes,
    isHybridPublicRoute,
    isPublicRoute,
    rutasVisibilidadHibrida,
    selectedVisibilityRoute,
    rutasSidebar,
    derivedScope,
    corporativosFiltrados,
    handleSincronizarCounterTags,
    loadCatalog,
    resetTagForm,
    populateTagForm,
    saveNavbarItem,
    saveSidebarItem,
    handleTagSubmit,
    confirmarEliminarTag,
    loading,
    savingTag,
    navbarItems,
    visibilityModal,
    setVisibilityModal,
    setSelectedVisibilityRouteId,
    menuTags,
    tagDeleteTarget,
    setTagDeleteTarget,
    tagDeleteBusy,
    sincronizandoContadores,
    tagForm,
    setTagForm,
    tenantsGlobales,
    superAdminTenants,
  } = useParametrizacionMenu();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Parametrizacion de navegacion</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Administra el menu del avatar y relaciona cada tag con una ruta principal por path.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadCatalog}>
          <RefreshCw className="h-4 w-4 mr-2" /> Recargar
        </Button>
      </div>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Menu del avatar</h2>
          <Badge variant="secondary">Dinamico</Badge>
        </div>
        <p className="text-sm text-muted-foreground -mt-2">
          Estos tags alimentan el dropdown del usuario autenticado, como Mi Perfil, Inicio o Membresia.
        </p>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <CardHeader>
              <CardTitle>{tagForm.id ? 'Editar tag del menu' : 'Crear tag del menu'}</CardTitle>
              <CardDescription>
                El tag queda relacionado a una ruta del catalogo principal y usa su path real.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombreTag">Nombre interno</Label>
                  <Input
                    id="nombreTag"
                    value={tagForm.nombreTag}
                    onChange={(e) => setTagForm((prev) => ({ ...prev, nombreTag: e.target.value }))}
                    placeholder="Ej: Menu perfil"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="codigoTag">Codigo</Label>
                  <Input
                    id="codigoTag"
                    value={tagForm.codigo}
                    onChange={(e) => setTagForm((prev) => ({ ...prev, codigo: e.target.value }))}
                    placeholder="Ej: MI_PERFIL_ADMIN"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Ruta relacionada</Label>
                  <GobernanzaModuloSearchableSelect
                    value={tagForm.rutaId}
                    onValueChange={(value) => setTagForm((prev) => ({ ...prev, rutaId: value }))}
                    options={routeOptions.map((option) => ({
                      value: option.value,
                      label: option.label,
                      searchText: option.label,
                    }))}
                    placeholder="Selecciona una ruta"
                    searchPlaceholder="Buscar por nombre o ruta…"
                    emptyMessage="Ninguna ruta coincide"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="labelTag">Label visible</Label>
                  <Input
                    id="labelTag"
                    value={tagForm.label}
                    onChange={(e) => setTagForm((prev) => ({ ...prev, label: e.target.value }))}
                    placeholder="Ej: Mi Perfil"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Icono</Label>
                  <Select
                    value={tagForm.iconKey}
                    onValueChange={(value) => setTagForm((prev) => ({ ...prev, iconKey: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un icono" />
                    </SelectTrigger>
                    <SelectContent>
                      {ICON_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="orderTag">Orden</Label>
                  <Input
                    id="orderTag"
                    type="number"
                    value={tagForm.order}
                    onChange={(e) => setTagForm((prev) => ({ ...prev, order: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Activo</Label>
                  <div className="h-10 px-3 border rounded-md flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Mostrar en menu</span>
                    <Switch
                      checked={tagForm.estado}
                      onCheckedChange={(checked) => setTagForm((prev) => ({ ...prev, estado: checked }))}
                    />
                  </div>
                </div>
              </div>

              {/* 3 selectores de tenant — el scope se deriva automáticamente */}
              <div className="space-y-3">
                <Label>Aplicacion por alcance</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* SuperAdmin — multi-selección; sin selección = alcance no restringe por SA */}
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SuperAdmin</p>
                    <div className="border rounded-md p-2 space-y-1 max-h-40 overflow-y-auto bg-background">
                      {superAdminTenants.length === 0 ? (
                        <p className="text-xs text-muted-foreground px-1">Sin SuperAdmins disponibles</p>
                      ) : (
                        superAdminTenants.map((sa) => {
                          const { primary } = describeTenantSuperAdminOption(sa);
                          return (
                            <label key={sa.iud} className="flex items-center gap-2 cursor-pointer text-sm py-0.5">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-gray-300 accent-primary"
                                checked={tagForm.tagTenantSuperAdminIds.includes(sa.iud)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setTagForm((prev) => {
                                    const next = checked
                                      ? [...prev.tagTenantSuperAdminIds.filter((x) => x !== sa.iud), sa.iud]
                                      : prev.tagTenantSuperAdminIds.filter((x) => x !== sa.iud);
                                    return { ...prev, tagTenantSuperAdminIds: next };
                                  });
                                }}
                              />
                              <span className="leading-tight">{primary}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                    {tagForm.tagTenantSuperAdminIds.length > 0 && (
                      <p className="text-xs text-muted-foreground">{tagForm.tagTenantSuperAdminIds.length} seleccionado(s)</p>
                    )}
                  </div>

                  {/* Global — multi-selección con checkboxes */}
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">TenantGlobal</p>
                    <div className="border rounded-md p-2 space-y-1 max-h-40 overflow-y-auto bg-background">
                      {actorScope.tenantGlobalId ? (
                        // TG propio: solo uno disponible
                        <label className="flex items-center gap-2 cursor-pointer text-sm py-0.5">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 accent-primary"
                            checked={tagForm.tagTenantGlobalIds.includes(actorScope.tenantGlobalId)}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const id = actorScope.tenantGlobalId!;
                              setTagForm(prev => ({
                                ...prev,
                                tagTenantGlobalIds: checked
                                  ? [...prev.tagTenantGlobalIds.filter(x => x !== id), id]
                                  : prev.tagTenantGlobalIds.filter(x => x !== id),
                                tagTenantCorporativoId: checked ? prev.tagTenantCorporativoId : null,
                              }));
                            }}
                          />
                          {tenantsGlobales.find(t => t.iud === actorScope.tenantGlobalId)?.razon_social
                            ?? tenantsGlobales.find(t => t.iud === actorScope.tenantGlobalId)?.titulo
                            ?? 'Mi TenantGlobal'}
                        </label>
                      ) : tenantsGlobales.length === 0 ? (
                        <p className="text-xs text-muted-foreground px-1">Sin tenants disponibles</p>
                      ) : (
                        tenantsGlobales.map(tg => (
                          <label key={tg.iud} className="flex items-center gap-2 cursor-pointer text-sm py-0.5">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-gray-300 accent-primary"
                              checked={tagForm.tagTenantGlobalIds.includes(tg.iud)}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setTagForm(prev => {
                                  const next = checked
                                    ? [...prev.tagTenantGlobalIds.filter(x => x !== tg.iud), tg.iud]
                                    : prev.tagTenantGlobalIds.filter(x => x !== tg.iud);
                                  return {
                                    ...prev,
                                    tagTenantGlobalIds: next,
                                    tagTenantCorporativoId: next.length === 0 ? null : prev.tagTenantCorporativoId,
                                  };
                                });
                              }}
                            />
                            {tg.razon_social ?? tg.titulo ?? tg.iud}
                          </label>
                        ))
                      )}
                    </div>
                    {tagForm.tagTenantGlobalIds.length > 0 && (
                      <p className="text-xs text-muted-foreground">{tagForm.tagTenantGlobalIds.length} seleccionado(s)</p>
                    )}
                  </div>

                  {/* Corporativo */}
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">TenantCorporativo</p>
                    <Select
                      value={tagForm.tagTenantCorporativoId ?? '__none__'}
                      onValueChange={(v) => setTagForm(prev => ({ ...prev, tagTenantCorporativoId: v === '__none__' ? null : v }))}
                      disabled={corporativosFiltrados.length === 0 && !actorScope.tenantCorporativoId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sin asignar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">— Sin asignar —</SelectItem>
                        {actorScope.tenantCorporativoId ? (
                          <SelectItem value={actorScope.tenantCorporativoId}>Mi Corporativo</SelectItem>
                        ) : corporativosFiltrados.map(c => (
                          <SelectItem key={c.iud} value={c.iud}>
                            {c.nombre}{tagForm.tagTenantGlobalIds.length === 0 && c.parentGlobalNombre ? ` (${c.parentGlobalNombre})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Scope derivado automáticamente */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Alcance resultante:</span>
                  <Badge variant={derivedScope.variant}>{derivedScope.label}</Badge>
                  <span className="text-xs text-muted-foreground">{derivedScope.desc}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="descripcionTag">Descripcion</Label>
                <Input
                  id="descripcionTag"
                  value={tagForm.descripcion}
                  onChange={(e) => setTagForm((prev) => ({ ...prev, descripcion: e.target.value }))}
                  placeholder="Que hace este item dentro del menu"
                />
              </div>

              <div className="space-y-3">
                <Label>Acceso adicional</Label>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="permitirSinTenant"
                    className="h-4 w-4 rounded border-gray-300 accent-primary"
                    checked={tagForm.permitirSinTenant}
                    onChange={(e) => setTagForm((prev) => ({ ...prev, permitirSinTenant: e.target.checked }))}
                  />
                  <Label htmlFor="permitirSinTenant" className="text-sm">
                    Permitir acceso sin tenant
                  </Label>
                </div>
                {tagForm.permitirSinTenant && (
                  <p className="text-xs text-muted-foreground pl-6">
                    Este tag será visible para usuarios que aún no tienen ningún tenant asignado.
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <Button onClick={handleTagSubmit} disabled={savingTag}>
                  {savingTag ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Guardando...
                    </>
                  ) : tagForm.id ? (
                    <>
                      <Save className="h-4 w-4 mr-2" /> Actualizar tag
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" /> Crear tag
                    </>
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={resetTagForm}>
                  Limpiar
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle>Tags configurados</CardTitle>
                <CardDescription>
                  Se listan en el orden que tendra el dropdown del avatar.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sincronizandoContadores}
                onClick={handleSincronizarCounterTags}
                title="Crea el contador (counterTags) faltante para cada tag y elimina los contadores huerfanos."
              >
                {sincronizandoContadores ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Sincronizar contadores
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {menuTags.length === 0 && (
                <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                  Aun no hay tags configurados para este menu.
                </div>
              )}

              {menuTags.map((tag, index) => (
                <div key={tag.iud} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="min-w-7 justify-center">
                          {Number(tag.secuenciaTag || index + 1)}
                        </Badge>
                        <p className="font-medium">{tag.label}</p>
                        <Badge variant={tag.estado ? 'default' : 'secondary'}>
                          {tag.estado ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{tag.nombreTag} - {tag.codigo}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="icon" onClick={() => populateTagForm(tag)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button type="button" variant="outline" size="icon" onClick={() => setTagDeleteTarget(tag)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <Separator />
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Ruta:</span> {tag.routeName}</p>
                    <p className="font-mono text-xs text-muted-foreground break-all">{tag.routePath}</p>
                    <p><span className="font-medium">Icono:</span> {tag.iconKey}</p>
                    <p><span className="font-medium">Secuencia:</span> {Number(tag.secuenciaTag || 0) || '—'}</p>
                    <p><span className="font-medium">Orden:</span> {tag.order}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(() => {
                        const saIds =
                          Array.isArray((tag as RouteMenuTag).tenantSuperAdminIds) && (tag as RouteMenuTag).tenantSuperAdminIds!.length > 0
                            ? (tag as RouteMenuTag).tenantSuperAdminIds!
                            : Array.isArray(tag.scope?.tenantSuperAdminIds) && (tag.scope as { tenantSuperAdminIds?: string[] }).tenantSuperAdminIds!.length
                              ? (tag.scope as { tenantSuperAdminIds: string[] }).tenantSuperAdminIds
                              : tag.tenantSuperAdminId || tag.scope?.tenantSuperAdminId
                                ? [String(tag.tenantSuperAdminId || tag.scope?.tenantSuperAdminId)]
                                : [];
                        const hasSuper = saIds.filter(Boolean).length > 0;
                        const globalIds = Array.isArray((tag as any).tenantGlobalIds) && (tag as any).tenantGlobalIds.length > 0
                          ? (tag as any).tenantGlobalIds
                          : Array.isArray(tag.scope?.tenantGlobalIds) && (tag.scope as any).tenantGlobalIds.length > 0
                            ? (tag.scope as any).tenantGlobalIds
                            : (tag.tenantGlobalId || tag.scope?.tenantGlobalId)
                              ? [tag.tenantGlobalId || tag.scope?.tenantGlobalId]
                              : [];
                        const hasGlobal = globalIds.filter(Boolean).length > 0;
                        const hasCorp = !!(tag.tenantCorporativoId || tag.scope?.tenantCorporativoId);
                        if (!hasSuper && !hasGlobal && !hasCorp) return <Badge variant="secondary">General</Badge>;
                        if (hasSuper && !hasGlobal && !hasCorp) return <Badge variant="outline">Solo SuperAdmin</Badge>;
                        if (hasSuper && hasGlobal && hasCorp) return <Badge variant="outline">SuperAdmin + Global + Corporativo</Badge>;
                        if (hasSuper && hasGlobal && !hasCorp) return <Badge variant="outline">Global + SuperAdmin</Badge>;
                        if (!hasSuper && hasGlobal && hasCorp) return <Badge variant="outline">Global + Corporativo</Badge>;
                        if (hasGlobal) return <Badge variant="outline">{globalIds.length > 1 ? 'Multi-Global' : 'Solo Global'}</Badge>;
                        if (hasCorp) return <Badge variant="outline">Solo Corporativo</Badge>;
                        return <Badge variant="secondary">General</Badge>;
                      })()}
                      {tag.permitirSinTenant && (
                        <Badge variant="secondary" className="bg-warning/10 text-warning border-warning/30">
                          Sin tenant
                        </Badge>
                      )}
                    </div>
                    {tag.descripcion && (
                      <p className="text-muted-foreground">{tag.descripcion}</p>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      {navbarItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Navbar publico</h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => setVisibilityModal({ open: true })}>
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Configurar estados
            </Button>
          </div>
          <p className="text-sm text-muted-foreground -mt-2">
            Esta configuracion se administra en privado desde aqui, pero el render del navbar se resuelve desde la API publica de rutas.
          </p>

          <Card>
            <CardContent className="pt-4 divide-y">
              {navbarItems.map((item, index) => (
                <div key={item.route.iud} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{item.route.name}</p>
                        {isHybridPublicRoute(item.route) && <Badge variant="outline">HYBRID</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">{item.route.path}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.saving && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                    <Switch
                      checked={item.enabled}
                      disabled={item.saving}
                      onCheckedChange={(checked) => saveNavbarItem(index, checked)}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}

      {rutasSidebar.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Sidebar privado</h2>
          </div>
          <p className="text-sm text-muted-foreground -mt-2">
            Desde aqui controlas la visibilidad privada. Si una ruta tambien aparece en el navbar publico, debe ser HYBRID.
          </p>

          <Card>
            <CardContent className="pt-4 divide-y">
              {rutasSidebar.map((route) => (
                <div key={route.iud} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{route.name}</p>
                        {isHybridPublicRoute(route) && <Badge variant="outline">HYBRID</Badge>}
                        {route.mostrarEnNavbarPublico === true && (
                          <Badge variant="secondary">Navbar publico</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">{route.path}</p>
                    </div>
                  </div>
                  <Switch
                    checked={route.mostrarEnSidebar === true}
                    onCheckedChange={(checked) => saveSidebarItem(route.iud, checked)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}

      <Dialog open={visibilityModal.open} onOpenChange={(open) => setVisibilityModal({ open })}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Estados de navbar publico y sidebar privado</DialogTitle>
            <DialogDescription>
              Desde este modal puedes activar rutas publicas en el navbar y, si la ruta es HYBRID, tambien dejar activa su visibilidad privada en sidebar.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {rutasVisibilidadHibrida.length === 0 && (
              <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                No hay rutas de tipo FORMULARIO disponibles para configurar desde este modal.
              </div>
            )}

            {rutasVisibilidadHibrida.length > 0 && (
              <Card>
                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-2">
                    <Label>Ruta seguridad tipo formulario</Label>
                    <Select value={selectedVisibilityRoute?.iud || ''} onValueChange={setSelectedVisibilityRouteId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona una ruta formulario" />
                      </SelectTrigger>
                      <SelectContent>
                        {rutasVisibilidadHibrida.map((route) => (
                          <SelectItem key={route.iud} value={route.iud}>
                            {route.name} - {route.path}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedVisibilityRoute && (
                    <>
                      <div className="rounded-lg border px-4 py-3 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium">{selectedVisibilityRoute.name}</p>
                          {isHybridPublicRoute(selectedVisibilityRoute) && <Badge variant="outline">HYBRID</Badge>}
                          {isPublicRoute(selectedVisibilityRoute) && !isHybridPublicRoute(selectedVisibilityRoute) && (
                            <Badge variant="secondary">PUBLIC</Badge>
                          )}
                          {selectedVisibilityRoute.mostrarEnNavbarPublico === true && (
                            <Badge variant="secondary">Navbar activo</Badge>
                          )}
                          {selectedVisibilityRoute.mostrarEnSidebar === true && (
                            <Badge variant="secondary">Sidebar activo</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground font-mono break-all">
                          {selectedVisibilityRoute.path}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Access actual: {getAccessTypeCodes(selectedVisibilityRoute).join(' + ') || 'Sin accessType'}
                        </p>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between rounded-lg border px-3 py-3">
                          <div className="space-y-1">
                            <p className="text-sm font-medium">Navbar publico</p>
                            <p className="text-xs text-muted-foreground">
                              Activa la ruta en el retorno de la API publica.
                            </p>
                          </div>
                          <Switch
                            checked={selectedVisibilityRoute.mostrarEnNavbarPublico === true}
                            onCheckedChange={(checked) => {
                              const index = navbarItems.findIndex((item) => item.route.iud === selectedVisibilityRoute.iud);
                              if (index >= 0) {
                                void saveNavbarItem(index, checked);
                              } else if (checked) {
                                toast.error('Esta ruta no puede activarse en navbar publico con el catalogo actual.');
                              }
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between rounded-lg border px-3 py-3">
                          <div className="space-y-1">
                            <p className="text-sm font-medium">Sidebar privado</p>
                            <p className="text-xs text-muted-foreground">
                              Si ambos estados quedan activos, la ruta debe ser HYBRID.
                            </p>
                          </div>
                          <Switch
                            checked={selectedVisibilityRoute.mostrarEnSidebar === true}
                            onCheckedChange={(checked) => void saveSidebarItem(selectedVisibilityRoute.iud, checked)}
                          />
                        </div>
                      </div>

                      {!isHybridPublicRoute(selectedVisibilityRoute) && (
                        <div className="rounded-lg border border-warning/20 bg-warning/10 px-3 py-2 text-xs text-warning">
                          Esta ruta no es HYBRID. Puedes activar solo uno de los dos estados al tiempo.
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!tagDeleteTarget}
        onOpenChange={(open) => {
          if (!open && !tagDeleteBusy) setTagDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="border-border bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Eliminar tag de menu</AlertDialogTitle>
            <AlertDialogDescription>
              {tagDeleteTarget ? (
                <>
                  Se eliminara permanentemente el tag <span className="font-semibold text-foreground">{tagDeleteTarget.label}</span> ({tagDeleteTarget.codigo}). Esta accion no se puede deshacer.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel disabled={tagDeleteBusy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirmarEliminarTag();
              }}
              disabled={tagDeleteBusy}
            >
              {tagDeleteBusy ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );

}
