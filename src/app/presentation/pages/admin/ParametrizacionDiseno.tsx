import Precarga from '@/app/presentation/components/common/Precarga';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ImageIcon, Upload, X } from 'lucide-react';
import { normalizeImageRenderUrl } from '@/app/utils/normalizeImageRenderUrl';
import { useParametrizacionDiseno } from './hooks/useParametrizacionDiseno';
import { ParametrizacionDisenoProps, DesignFormState } from './hooks/parametrizacionDisenoTipos';

export default function ParametrizacionDiseno(props: ParametrizacionDisenoProps): React.ReactElement {
  const { hideRouteSelector = false } = props;
  const {
    routeOptions,
    updateForm,
    updateToggle,
    handleUploadLoginBackground,
    handleSave,
    loading,
    saving,
    selectedRoute,
    setSelectedRoute,
    form,
    accionesTenant,
    accionesSistema,
    uploadingLoginBackground,
  } = useParametrizacionDiseno(props);

  if (loading) {
    return <Precarga mensaje="Cargando parametrización de diseño" />;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Parametrización de Diseño por Ruta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {!hideRouteSelector && (
            <div className="space-y-2">
              <Label>Ruta a configurar (dinámica desde backend)</Label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={selectedRoute}
                onChange={(event) => setSelectedRoute(event.target.value)}
              >
                {routeOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tipografía</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Fuente base</Label>
                <Input value={form.fontFamilyBase} onChange={(e) => updateForm('fontFamilyBase', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Fuente heading</Label>
                <Input value={form.fontFamilyHeading} onChange={(e) => updateForm('fontFamilyHeading', e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Colores Base</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Primary (Light)</Label>
                <Input placeholder="328 78% 54%" value={form.lightPrimary} onChange={(e) => updateForm('lightPrimary', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Primary (Dark)</Label>
                <Input placeholder="328 78% 54%" value={form.darkPrimary} onChange={(e) => updateForm('darkPrimary', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Background (Light)</Label>
                <Input placeholder="0 0% 100%" value={form.lightBackground} onChange={(e) => updateForm('lightBackground', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Background (Dark)</Label>
                <Input placeholder="328 35% 12%" value={form.darkBackground} onChange={(e) => updateForm('darkBackground', e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Botones</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Radio</Label>
                <Input placeholder="0.5rem" value={form.buttonRadius} onChange={(e) => updateForm('buttonRadius', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Peso fuente</Label>
                <Input placeholder="600" value={form.buttonWeight} onChange={(e) => updateForm('buttonWeight', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Altura</Label>
                <Input placeholder="40px" value={form.buttonHeight} onChange={(e) => updateForm('buttonHeight', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Sombra</Label>
                <Input placeholder="0 2px 8px rgba(0,0,0,.15)" value={form.buttonShadow} onChange={(e) => updateForm('buttonShadow', e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cards</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Radio card</Label>
                <Input placeholder="0.75rem" value={form.cardRadius} onChange={(e) => updateForm('cardRadius', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Sombra card</Label>
                <Input placeholder="0 1px 2px rgba(0,0,0,.06)" value={form.cardShadow} onChange={(e) => updateForm('cardShadow', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Borde card</Label>
                <Input placeholder="345 100% 95%" value={form.cardBorder} onChange={(e) => updateForm('cardBorder', e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Inputs</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Radio input</Label>
                <Input placeholder="0.5rem" value={form.inputRadius} onChange={(e) => updateForm('inputRadius', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Borde input</Label>
                <Input placeholder="345 100% 95%" value={form.inputBorder} onChange={(e) => updateForm('inputBorder', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Fondo input</Label>
                <Input placeholder="0 0% 100%" value={form.inputBackground} onChange={(e) => updateForm('inputBackground', e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fondo del Login</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
                <div
                  className="flex h-40 items-center justify-center overflow-hidden rounded-md border bg-muted"
                >
                  {form.loginBackgroundUrl ? <ImagenDinamica src={normalizeImageRenderUrl(form.loginBackgroundUrl)} alt="Fondo del login" className="h-full w-full object-contain" /> : null}
                  {!form.loginBackgroundUrl && (
                    <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                      <ImageIcon className="h-8 w-8" />
                      Sin imagen
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>URL publica de la imagen</Label>
                    <Input
                      value={form.loginBackgroundUrl}
                      onChange={(e) => updateForm('loginBackgroundUrl', e.target.value)}
                      placeholder="/api/front/imgFondo/ver/id"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild type="button" variant="outline" disabled={uploadingLoginBackground}>
                      <label className="cursor-pointer">
                        <Upload className="mr-2 h-4 w-4" />
                        {uploadingLoginBackground ? 'Subiendo...' : 'Subir imagen'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            handleUploadLoginBackground(file);
                          }}
                        />
                      </label>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => updateForm('loginBackgroundUrl', '')}
                      disabled={!form.loginBackgroundUrl}
                    >
                      <X className="mr-2 h-4 w-4" />
                      Quitar
                    </Button>

                    <label className="flex items-center gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={form.loginBackgroundEnabled}
                        onChange={(e) => updateToggle('loginBackgroundEnabled', e.target.checked)}
                      />
                      Habilitada
                    </label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Avanzado (tokens adicionales)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label>Tokens adicionales (JSON)</Label>
              <Textarea
                rows={8}
                value={form.tokensJson}
                onChange={(e) => updateForm('tokensJson', e.target.value)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Gobernanza de Navegacion</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Aqui parametrizas el helper gobernado que usa login, logout y redirecciones base del frontend.
              </p>

              {[
                ['loginPath', 'loginEnabled', 'Ruta Login'],
                ['postLoginPath', 'postLoginEnabled', 'Ruta Post Login'],
                ['logoutPath', 'logoutEnabled', 'Ruta Logout'],
                ['registerPath', 'registerEnabled', 'Ruta Registro'],
                ['forgotPasswordPath', 'forgotPasswordEnabled', 'Ruta Recuperar Contrasena'],
                ['publicHomePath', 'publicHomeEnabled', 'Ruta Home Publica']
              ].map(([pathKey, enabledKey, label]) => (
                <div key={pathKey} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-end">
                  <div className="space-y-2">
                    <Label>{label}</Label>
                    <Input
                      value={String(form[pathKey as keyof DesignFormState] || '')}
                      onChange={(e) => updateForm(pathKey as keyof DesignFormState, e.target.value)}
                      placeholder="/mi/ruta"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={Boolean(form[enabledKey as keyof DesignFormState])}
                      onChange={(e) => updateToggle(enabledKey as keyof DesignFormState, e.target.checked)}
                    />
                    Habilitada
                  </label>
                </div>
              ))}

              <div className="space-y-2">
                <Label>Whitelist de rutas permitidas (JSON)</Label>
                <Textarea
                  rows={8}
                  value={form.allowedPathsJson}
                  onChange={(e) => updateForm('allowedPathsJson', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Solo se aplican rutas internas presentes en esta whitelist; lo demas cae al fallback seguro.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar diseño de ruta'}
            </Button>
            <Badge variant="secondary">Se aplica a pública/privada según la ruta seleccionada del backend</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vista previa por componente</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="rounded-xl p-6 border space-y-4"
            style={{
              backgroundColor: form.lightBackground ? `hsl(${form.lightBackground})` : 'hsl(var(--background))',
              color: 'hsl(var(--foreground))',
              fontFamily: form.fontFamilyBase || 'var(--font-family-base)'
            }}
          >
            <h3
              style={{ fontFamily: form.fontFamilyHeading || 'var(--font-family-heading)' }}
              className="text-xl font-bold"
            >
              Preview del diseño para {selectedRoute}
            </h3>

            <div
              className="p-4 border"
              style={{
                borderRadius: form.cardRadius || '0.75rem',
                boxShadow: form.cardShadow || '0 1px 2px rgba(0,0,0,.06)',
                borderColor: form.cardBorder ? `hsl(${form.cardBorder})` : 'hsl(var(--border))'
              }}
            >
              <p className="text-sm mb-3">Componente Card de muestra</p>
              <Input
                placeholder="Input de muestra"
                style={{
                  borderRadius: form.inputRadius || '0.5rem',
                  borderColor: form.inputBorder ? `hsl(${form.inputBorder})` : 'hsl(var(--input))',
                  backgroundColor: form.inputBackground ? `hsl(${form.inputBackground})` : undefined
                }}
              />
            </div>

            <button
              type="button"
              style={{
                backgroundColor: form.lightPrimary ? `hsl(${form.lightPrimary})` : 'hsl(var(--button))',
                color: 'hsl(var(--button-foreground))',
                borderRadius: form.buttonRadius || 'var(--radius)',
                fontWeight: Number(form.buttonWeight || '600'),
                height: form.buttonHeight || '40px',
                boxShadow: form.buttonShadow || undefined,
                paddingInline: '1rem'
              }}
            >
              Botón de muestra
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Acciones desde Backend</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">Acciones permitidas en tu tenant/herencia</h4>
            <div className="flex flex-wrap gap-2">
              {accionesTenant.length > 0 ? accionesTenant.map((accion) => (
                <Badge key={accion._id || accion.iud || accion.method} variant="secondary">
                  {accion.etiquetas || accion.method}
                </Badge>
              )) : <span className="text-sm text-muted-foreground">Sin acciones permitidas</span>}
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Catálogo global de acciones</h4>
            <div className="flex flex-wrap gap-2">
              {accionesSistema.length > 0 ? accionesSistema.map((accion) => (
                <Badge key={accion._id || accion.iud || `${accion.method}-${accion.etiquetas}`} variant="outline">
                  {accion.etiquetas || accion.method}
                </Badge>
              )) : <span className="text-sm text-muted-foreground">Sin acciones activas en sistema</span>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

}
