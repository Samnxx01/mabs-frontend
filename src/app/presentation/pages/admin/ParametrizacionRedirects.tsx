import Precarga from '@/app/presentation/components/common/Precarga';
import { GobernanzaModuloSearchableSelect } from './gobernanza/GobernanzaModuloSearchableSelect';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Save, RefreshCw, Route, Link2 } from 'lucide-react';
import { REDIRECT_FIELDS } from '@/app/services/admin/redirectsFormService';
import { useParametrizacionRedirects } from './hooks/useParametrizacionRedirects';

interface ParametrizacionRedirectsProps {
  compact?: boolean;
  embeddedInUsuariosTenant?: boolean;
}

export default function ParametrizacionRedirects({
  compact = false,
  embeddedInUsuariosTenant = false,
}: ParametrizacionRedirectsProps): React.ReactElement {
  const {
    isTenantSuperAdmin, loading, saving, form, scopeOptions, selectedScopeValue, seleccionarScope,
    updateField, seleccionarPath, opcionesDeCampo, loadData, handleSave, handleSincronizarIds,
  } = useParametrizacionRedirects();

  if (!isTenantSuperAdmin) {
    return (
      <Card>
        <CardContent className="py-6 text-sm text-muted-foreground">
          Este panel solo esta disponible para tenantSuperAdmin.
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return <Precarga mensaje="Cargando parametrización de redirects" />;
  }

  return (
    <Card className="shadow-lg border-border">
      <CardHeader className={compact ? 'pb-4' : undefined}>
        <div className="flex items-center gap-2">
          <Route className="h-5 w-5 text-primary" />
          <CardTitle>Redirects del modulo</CardTitle>
          <Badge variant="secondary">Gobernanza</Badge>
          {embeddedInUsuariosTenant && <Badge variant="outline">Usuarios Tenant</Badge>}
        </div>
        <CardDescription>
          Parametriza los `navigate` y `redirect` base del frontend solo desde tenantSuperAdmin.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className={`grid gap-4 ${compact ? 'xl:grid-cols-2' : 'lg:grid-cols-2'}`}>
          <div className="rounded-lg border p-4 space-y-4">
            <div>
              <p className="text-sm font-semibold">Scope de configuracion</p>
              <p className="text-xs text-muted-foreground">
                Elige si la configuracion se guarda global o para un tenantGlobal visible desde tu jerarquia.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Scope tenantSuperAdmin</Label>
              <GobernanzaModuloSearchableSelect
                value={selectedScopeValue}
                onValueChange={seleccionarScope}
                options={scopeOptions.map((option) => ({ value: option.value, label: option.label, searchText: option.label }))}
                placeholder="Selecciona el scope a parametrizar"
                searchPlaceholder="Buscar tenant…"
                emptyMessage="Ningún tenant coincide"
              />
              <p className="text-xs text-muted-foreground">
                Puedes dejarlo global o apuntarlo a un tenantGlobal visible desde tu jerarquia. Al seleccionar uno, editas los redirects que aplican a ese tenant y su contexto corporativo.
              </p>
            </div>
          </div>
        </div>

        <div className={`grid gap-4 ${compact ? 'xl:grid-cols-2' : 'lg:grid-cols-2'}`}>
          {REDIRECT_FIELDS.map((field) => (
            <div key={field.key} className="rounded-lg border p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">{field.label}</p>
                  <p className="text-xs text-muted-foreground">{field.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Activo</span>
                  <Switch
                    checked={form[field.key].enabled}
                    onCheckedChange={(checked) => updateField(field.key, { enabled: checked })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Path</Label>
                <GobernanzaModuloSearchableSelect
                  value={form[field.key].path || ''}
                  onValueChange={(value) => seleccionarPath(field.key, value)}
                  options={opcionesDeCampo(field.key).map((path) => ({ value: path, label: path, searchText: path }))}
                  placeholder="Selecciona un path de rutasSeguridad"
                  searchPlaceholder="Buscar ruta…"
                  emptyMessage="Ninguna ruta coincide"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void handleSave()} disabled={saving}>
            {saving ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {saving ? 'Guardando...' : 'Guardar redirects'}
          </Button>
          <Button
            variant="outline"
            onClick={() => void handleSincronizarIds()}
            disabled={saving}
          >
            <Link2 className="h-4 w-4 mr-2" />
            Sincronizar IDs rutasSeguridad
          </Button>
          <Button
            variant="outline"
            onClick={() => void loadData()}
            disabled={saving}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Recargar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
