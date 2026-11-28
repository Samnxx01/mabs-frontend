import React, { useState } from 'react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Play, RotateCcw, Settings2 } from 'lucide-react';
import type { FieldSpec } from './parametrizacionCatologTenantDatos';
import { SeccionIcono, MethodBadge, FieldRow } from './ParametrizacionCatologTenantPartes';
import { useParametrizacionCatologTenant } from './hooks/useParametrizacionCatologTenant';
import { CatalogoSecuenciaNvlDialog } from './components/catalogo-tenant/CatalogoSecuenciaNvlDialog';
import { CatalogoNvlDialog } from './components/catalogo-tenant/CatalogoNvlDialog';
import { CatalogoReintentosDialog } from './components/catalogo-tenant/CatalogoReintentosDialog';
import { CatalogoListaNvlEditDialog } from './components/catalogo-tenant/CatalogoListaNvlEditDialog';
import { CatalogoSidebar } from './components/catalogo-tenant/CatalogoSidebar';
import { CatalogoAdminDialog } from './components/catalogo-tenant/CatalogoAdminDialog';
import { AYUDAS, BARRAS_ACCION, COMPONENTES_CAMPO, VISTAS_RESPUESTA } from './components/catalogo-tenant/registroComponentes';

function ParametrizacionCatologTenant(): React.ReactElement {
  const ctx = useParametrizacionCatologTenant();
  const {
    secciones, tonosMetodo, catalogoCargando, catalogoError, recargarCatalogo,
    selectedEndpoint, canManageGlobalNvlState, isSelectedEndpointBlocked, getField, setField, handleClean, handleRun,
    isRunning, resultText, nvlGlobalListData,
  } = ctx;
  const [adminAbierto, setAdminAbierto] = useState(false);

  const eid = selectedEndpoint.id;
  const comportamiento = selectedEndpoint.comportamiento ?? {};
  const seccion = secciones.find((s) => s.id === selectedEndpoint.section);
  const Ayuda = AYUDAS[comportamiento.ayuda ?? ''];
  const Barra = BARRAS_ACCION[comportamiento.barra ?? ''];
  const Vista = VISTAS_RESPUESTA[comportamiento.vistaRespuesta ?? ''];

  const renderField = (field: FieldSpec): React.ReactNode => {
    const Componente = COMPONENTES_CAMPO[field.componente ?? ''];
    if (Componente) return <Componente ctx={ctx} field={field} eid={eid} />;
    const value = getField(eid, field.name);
    if (field.type === 'boolean') {
      return (
        <Select value={value || ''} onValueChange={(v) => setField(eid, field.name, v)}
          disabled={field.requierePermiso && !canManageGlobalNvlState}>
          <SelectTrigger><SelectValue placeholder="Selecciona true o false" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="true">true — activado</SelectItem>
            <SelectItem value="false">false — desactivado</SelectItem>
          </SelectContent>
        </Select>
      );
    }
    if (field.type === 'textarea') {
      return <Textarea rows={4} value={value} placeholder={field.placeholder || ''} onChange={(e) => setField(eid, field.name, e.target.value)} />;
    }
    return (
      <Input value={value} type={field.type === 'number' ? 'number' : 'text'}
        placeholder={field.placeholder || `Ingresa ${field.label}`}
        readOnly={field.readOnly}
        className={field.readOnly ? 'bg-muted text-muted-foreground' : undefined}
        onChange={(e) => setField(eid, field.name, e.target.value)} />
    );
  };

  const grupo = (titulo: string | null, fields: FieldSpec[]) => fields.length > 0 && (
    <div className="space-y-4">
      {titulo && (
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide">{titulo}</span>
          <Separator className="flex-1" />
        </div>
      )}
      {fields.map((field) => (
        <FieldRow key={`${eid}-${field.name}`} field={field}>{renderField(field)}</FieldRow>
      ))}
    </div>
  );

  if (catalogoCargando) return <Precarga variante="linea" mensaje="Cargando catálogo" />;

  const admin = <CatalogoAdminDialog ctx={ctx} open={adminAbierto} onOpenChange={setAdminAbierto} />;

  if (!eid) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-6 text-foreground">
        <p className="text-sm">{catalogoError || 'El catálogo no tiene endpoints activos.'}</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void recargarCatalogo()}>Reintentar</Button>
          {ctx.catalogo.puedeGestionar && <Button onClick={() => setAdminAbierto(true)}>Administrar catálogo</Button>}
        </div>
        {admin}
      </div>
    );
  }

  const pathFields = selectedEndpoint.fields.filter((f) => f.pathParam);
  const bodyFields = selectedEndpoint.fields.filter((f) => !f.pathParam && !f.header);
  const mostrarResultado = Boolean(resultText || isRunning || (Vista && nvlGlobalListData.length > 0));

  return (
    <>
      <CatalogoSecuenciaNvlDialog ctx={ctx} />
      <CatalogoNvlDialog ctx={ctx} />
      <CatalogoReintentosDialog ctx={ctx} />
      <CatalogoListaNvlEditDialog ctx={ctx} />
      {admin}

      <div className="flex h-full min-h-screen bg-background text-foreground">
        <CatalogoSidebar ctx={ctx} onAdministrar={() => setAdminAbierto(true)} />

        <main className="flex-1 overflow-auto">
          <div className="max-w-3xl mx-auto p-6 space-y-5">
            <div>
              <p className="text-xs mb-1 flex items-center gap-1.5">
                <SeccionIcono seccion={seccion} />
                <span>{seccion?.label}</span>
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <MethodBadge method={selectedEndpoint.method} tono={tonosMetodo[selectedEndpoint.method]} />
                <h1 className="text-2xl font-bold">{selectedEndpoint.title}</h1>
                {Ayuda ? <Ayuda /> : null}
              </div>
            </div>

            <Card className="border-border">
              <CardContent className="pt-4 pb-4 space-y-2">
                <code className="block rounded bg-muted px-3 py-2 text-xs text-muted-foreground font-mono break-all">
                  {selectedEndpoint.path}
                </code>
                <p className="text-sm">{selectedEndpoint.description}</p>
                {isSelectedEndpointBlocked && (
                  <p className="rounded bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
                    Solo el scope `tenantSuperAdmin` del JWT puede guardar o ejecutar esta accion. `tenantGlobal` y `tenantCorporativo` quedan sin accion.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings2 className="h-4 w-4" />
                  Parametros
                </CardTitle>
                {selectedEndpoint.fields.length === 0 && (
                  <CardDescription>Este endpoint no requiere parametros. Haz clic en Ejecutar para probarlo.</CardDescription>
                )}
              </CardHeader>
              {(selectedEndpoint.fields.length > 0 || Barra) && (
                <CardContent className="space-y-5">
                  {grupo('Path params', pathFields)}
                  {grupo(pathFields.length > 0 ? 'Body' : null, bodyFields)}
                  {Barra ? <Barra ctx={ctx} /> : null}
                </CardContent>
              )}
            </Card>

            <div className="flex items-center gap-3">
              <Button onClick={() => void handleRun(selectedEndpoint)} disabled={isRunning || isSelectedEndpointBlocked} className="gap-2">
                {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {isRunning ? 'Ejecutando...' : comportamiento.textoBoton || 'Ejecutar'}
              </Button>
              <Button variant="outline" onClick={() => handleClean(eid)} disabled={isRunning} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Limpiar
              </Button>
            </div>

            {mostrarResultado && (
              <Card className="border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Respuesta</CardTitle>
                </CardHeader>
                <CardContent>
                  {isRunning ? (
                    <div className="flex items-center gap-2 text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Ejecutando solicitud...
                    </div>
                  ) : Vista ? (
                    <Vista ctx={ctx} />
                  ) : (
                    <pre className="overflow-auto rounded border border-border bg-background text-foreground p-4 text-xs font-mono leading-relaxed max-h-[400px] whitespace-pre-wrap break-words">
                      {resultText}
                    </pre>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </>
  );
}

export default ParametrizacionCatologTenant;
