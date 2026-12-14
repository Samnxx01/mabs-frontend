import Precarga from '@/app/presentation/components/common/Precarga';
import type React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { HelpCircle, Loader2, Play, RefreshCw, Settings2 } from 'lucide-react';
import { useTenantCorporativo } from '@/app/hooks/admin/useTenantCorporativo';
import type { HttpMethod, EndpointActor, EndpointSection } from '@/app/types/tenantCorporativo';

const METHOD_STYLE: Record<HttpMethod, string> = {
  GET: 'bg-info/10 text-info border-info/20',
  POST: 'bg-success/10 text-success border-success/20',
  PUT: 'bg-warning/10 text-warning border-warning/20',
  DELETE: 'bg-destructive/10 text-destructive border-destructive/20',
};

const ACTOR_STYLE: Record<EndpointActor, string> = {
  tenantSuperAdmin: 'bg-info/10 text-info border-info/20',
  tenantGlobal: 'bg-destructive/10 text-destructive border-destructive/20',
  ambos: 'bg-muted text-foreground border-slate-200',
};

const SECTION_LABEL: Record<EndpointSection, string> = {
  corporativo: 'Gestion Tenant Corporativo',
  permisos: 'Permisos Corporativos',
  catalogos: 'Catalogos Corporativos',
  cargos: 'Cargos Corporativos',
};

const TenantCorporativo: React.FC = () => {
  const {
    endpointModal,
    setEndpointModal,
    result,
    loading,
    search,
    setSearch,
    loadingSelects,
    catalogItems,
    catalogItemsLoaded,
    catalogSeedRunning,
    handleCatalogSeedDefaults,
    endpointGroups,
    getField,
    setField,
    handleRun,
    handleClean,
    getOptionsForField,
  } = useTenantCorporativo();

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Card className="border-destructive/10">
        <CardHeader>
          <CardTitle className="text-foreground">Tenant Corporativo</CardTitle>
          <CardDescription>
            Consola de gestion para tenants corporativos. Incluye creacion, permisos y catalogos. Ejecuta con JWT actual.
          </CardDescription>
          <div className="pt-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar endpoint por titulo, ruta o metodo..."
            />
          </div>
        </CardHeader>
      </Card>

      {(Object.keys(endpointGroups) as EndpointSection[]).map((section) => {
        const sectionEndpoints = endpointGroups[section];
        if (!sectionEndpoints.length) return null;
        return (
          <Card key={section} className="border-destructive/10">
            <CardHeader>
              <CardTitle className="text-xl">{SECTION_LABEL[section]}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {sectionEndpoints.map((endpoint) => (
                <div key={endpoint.id} className="rounded-xl border border-destructive/10 bg-card p-4">
                  <div className="mb-2 flex items-center justify-between gap-2 flex-wrap">
                    <Badge className={METHOD_STYLE[endpoint.method]}>{endpoint.method}</Badge>
                    <Badge className={ACTOR_STYLE[endpoint.actor]}>{endpoint.actor}</Badge>
                  </div>
                  <h3 className="text-xl font-semibold text-foreground">{endpoint.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{endpoint.description}</p>
                  <div className="mt-3 rounded bg-muted px-3 py-2 text-xs text-foreground">{endpoint.path}</div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={() => setEndpointModal(endpoint)}>
                      <Settings2 className="mr-2 h-4 w-4" />
                      Configurar
                    </Button>
                    <Button onClick={() => void handleRun(endpoint)} disabled={!!loading[endpoint.id]}>
                      <Play className="mr-2 h-4 w-4" />
                      {loading[endpoint.id] ? 'Ejecutando...' : 'Ejecutar'}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}

      <Dialog open={!!endpointModal} onOpenChange={(open) => !open && setEndpointModal(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[980px]">
          {endpointModal && (
            <>
              <DialogHeader>
                <DialogTitle>{endpointModal.title}</DialogTitle>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge className={METHOD_STYLE[endpointModal.method]}>{endpointModal.method}</Badge>
                  <Badge className={ACTOR_STYLE[endpointModal.actor]}>{endpointModal.actor}</Badge>
                  <code className="rounded bg-muted px-2 py-1 text-xs">{endpointModal.path}</code>
                </div>
                <div className="mt-2 flex items-start gap-2 rounded-md border border-info/10 bg-info/10 px-3 py-2 text-xs text-info">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                  <span>{endpointModal.description}</span>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                {endpointModal.id === 'perm-corporativo-guardar-catalogo' && (
                  <div className="rounded-md border border-success/20 bg-success/10 p-3 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-success font-medium">
                        CLIENTE y EMPLEADO se crean automáticamente al guardar si aún no existen.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={catalogSeedRunning}
                        onClick={() => void handleCatalogSeedDefaults()}
                        className="shrink-0 text-xs"
                      >
                        {catalogSeedRunning
                          ? <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          : <RefreshCw className="mr-1 h-3 w-3" />}
                        Inicializar defaults
                      </Button>
                    </div>
                    {catalogItemsLoaded && catalogItems.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-2">
                          {catalogItems.filter((c) => c.esDefault).map((c) => (
                            <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-muted-foreground font-mono">
                              🔒 {c.tipo_comprador} <span className="text-muted-foreground">({c.sigla})</span>
                            </span>
                          ))}
                          {catalogItems.filter((c) => !c.esDefault).map((c) => (
                            <span key={c.iud} className="inline-flex items-center gap-1 rounded bg-card border border-slate-200 px-2 py-0.5 text-foreground font-mono">
                              {c.tipo_comprador} <span className="text-muted-foreground">({c.sigla})</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {catalogItemsLoaded && catalogItems.length === 0 && (
                      <p className="text-muted-foreground italic">Sin catálogos registrados aún. Usa "Inicializar defaults" para crear CLIENTE y EMPLEADO.</p>
                    )}
                  </div>
                )}
                <div className="grid gap-3">
                  {endpointModal.fields.length === 0 && (
                    <p className="text-sm text-muted-foreground">Este endpoint no requiere body adicional.</p>
                  )}
                  {endpointModal.fields.map((field) => {
                    const opts = getOptionsForField(field.name);
                    const isMulti = field.name === 'accionesUsu';
                    const isCatalogSelect = field.type === 'id';
                    const isTextArea = field.type === 'textarea' || field.type === 'json';
                    const isPlainText = field.type === 'text' || (field.type === 'id' && field.pathParam);

                    return (
                      <div key={field.name} className="space-y-1">
                        <Label>
                          {field.label}
                          {field.required ? ' *' : ''}
                          {field.pathParam ? ' (path)' : ''}
                          {field.header ? ' (header)' : ''}
                        </Label>

                        {isTextArea ? (
                          <Textarea
                            value={getField(endpointModal.id, field.name)}
                            placeholder={field.placeholder || `Ingresa ${field.label}`}
                            onChange={(e) => setField(endpointModal.id, field.name, e.target.value)}
                          />
                        ) : isPlainText ? (
                          <Input
                            value={getField(endpointModal.id, field.name)}
                            placeholder={field.placeholder || `Ingresa ${field.label}`}
                            onChange={(e) => setField(endpointModal.id, field.name, e.target.value)}
                          />
                        ) : isMulti ? (
                          <div className="rounded-lg border border-slate-300 bg-card p-2">
                            <div className="mb-2 flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={opts.length === 0}
                                onClick={() => setField(endpointModal.id, field.name, opts.map((o) => o.id).join(','))}
                              >
                                Seleccionar todas
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setField(endpointModal.id, field.name, '')}
                              >
                                Limpiar
                              </Button>
                              <span className="ml-auto rounded bg-muted px-2 py-1 text-xs text-foreground">
                                Seleccionadas: {getField(endpointModal.id, field.name).split(',').map((i) => i.trim()).filter(Boolean).length}
                              </span>
                            </div>
                            <div className="max-h-40 overflow-auto rounded-md border border-slate-200 bg-muted p-2">
                              {loadingSelects ? (
                                <p className="px-2 py-1 text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Cargando acciones" /></p>
                              ) : opts.length === 0 ? (
                                <p className="px-2 py-1 text-xs text-muted-foreground">Sin acciones disponibles en el sistema</p>
                              ) : (
                                opts.map((option) => {
                                  const selected = new Set(
                                    getField(endpointModal.id, field.name).split(',').map((i) => i.trim()).filter(Boolean)
                                  );
                                  return (
                                    <label key={option.id} className="mb-1 flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-card">
                                      <input
                                        type="checkbox"
                                        checked={selected.has(option.id)}
                                        onChange={(e) => {
                                          const next = new Set(selected);
                                          if (e.target.checked) next.add(option.id);
                                          else next.delete(option.id);
                                          setField(endpointModal.id, field.name, Array.from(next).join(','));
                                        }}
                                      />
                                      <span>{option.label}</span>
                                    </label>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        ) : isCatalogSelect ? (
                          <select
                            className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                            value={getField(endpointModal.id, field.name)}
                            disabled={loadingSelects}
                            onChange={(e) => setField(endpointModal.id, field.name, e.target.value)}
                          >
                            <option value="">
                              {loadingSelects
                                ? 'Cargando...'
                                : opts.length === 0
                                ? `Sin ${field.label.toLowerCase()} — crea el catálogo primero`
                                : `Selecciona ${field.label.toLowerCase()}`}
                            </option>
                            {opts.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Input
                            value={getField(endpointModal.id, field.name)}
                            placeholder={field.placeholder || `Ingresa ${field.label}`}
                            onChange={(e) => setField(endpointModal.id, field.name, e.target.value)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <Button onClick={() => void handleRun(endpointModal)} disabled={!!loading[endpointModal.id]}>
                    <Play className="mr-2 h-4 w-4" />
                    {loading[endpointModal.id] ? 'Ejecutando...' : 'Ejecutar'}
                  </Button>
                  <Button variant="outline" onClick={() => handleClean(endpointModal.id)}>
                    Limpiar formulario
                  </Button>
                </div>

                <Textarea
                  className="min-h-[180px] font-mono text-xs"
                  readOnly
                  value={result[endpointModal.id] || 'Aun sin respuesta'}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TenantCorporativo;
