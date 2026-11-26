import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { List, Loader2, Pencil, Play, RotateCcw, Settings2, Trash2, Wand2 } from 'lucide-react';
import { NvlGlobalCrearHelpButton } from './gobernanza/NvlGlobalCrearHelpButton';
import DominiosRegistradosSelect from './components/dominios/DominiosRegistradosSelect';
import { dominioAFormulario } from './components/dominios/dominioFormulario';
import { FieldSpec, NvlGlobalItem, SECTION_COLOR, SECTION_LABEL } from './parametrizacionCatologTenantDatos';
import { SECTION_ICON, MethodBadge, FieldRow } from './ParametrizacionCatologTenantPartes';
import { useParametrizacionCatologTenant } from './hooks/useParametrizacionCatologTenant';
import { CatalogoSecuenciaNvlDialog } from './components/catalogo-tenant/CatalogoSecuenciaNvlDialog';
import { CatalogoNvlDialog } from './components/catalogo-tenant/CatalogoNvlDialog';
import { CatalogoReintentosDialog } from './components/catalogo-tenant/CatalogoReintentosDialog';
import { CatalogoListaNvlEditDialog } from './components/catalogo-tenant/CatalogoListaNvlEditDialog';
import { CatalogoSidebar } from './components/catalogo-tenant/CatalogoSidebar';

function ParametrizacionCatologTenant(): React.ReactElement {
  const ctx = useParametrizacionCatologTenant();
  const {
    selectedEndpoint,
    canManageGlobalNvlState,
    isSelectedEndpointBlocked,
    getField,
    setField,
    currentRetryCount,
    handleClean,
    getSortedNvlGlobales,
    fetchNvlGlobalList,
    openNvlModal,
    openNvlSequenceModal,
    openNvlListEditModal,
    handleDeactivateNvlGlobal,
    handleDeleteNvlGlobal,
    openRetryModal,
    handleRun,
    isRunning,
    resultText,
    setFieldValues,
    setResult,
    loading,
    nvlModalLoading,
    nvlSequenceLoading,
    nvlSequenceState,
    retryModalLoading,
    nvlGlobalListData,
    nvlGlobalListLoading,
    nvlGlobalActionId,
    dominiosRevision,
  } = ctx;

  // ── Render campo ──────────────────────────────────────────────
  const renderField = (field: FieldSpec, eid: string): React.ReactNode => {
    const value = getField(eid, field.name);
    if (eid === 'dom-actualizar' && field.name === 'id') {
      return <DominiosRegistradosSelect value={value} disabled={Boolean(loading[eid])} revision={dominiosRevision}
        onSelect={(dominio) => {
          setFieldValues((prev) => ({ ...prev, [eid]: dominioAFormulario(dominio) }));
          setResult((prev) => ({ ...prev, [eid]: '' }));
        }} />;
    }
    const isGlobalNvlStateField =
      field.name === 'securityPlatform' &&
      (eid === 'nvlg-crear' || eid === 'nvlg-param-modificar');
    if (field.type === 'boolean') {
      return (
        <Select
          value={value || ''}
          onValueChange={(v) => setField(eid, field.name, v)}
          disabled={isGlobalNvlStateField && !canManageGlobalNvlState}
        >
          <SelectTrigger><SelectValue placeholder="Selecciona true o false" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="true">true — activado</SelectItem>
            <SelectItem value="false">false — desactivado</SelectItem>
          </SelectContent>
        </Select>
      );
    }
    if (eid === 'nvlg-crear' && field.name === 'nvl') {
      /**
       * Mismo origen que el modal «Catálogo NVL guardado»: GET catálogo `generacionGlobalNvlRoles`
       * (`nvlGlobalListData`). Se enriquece con secuencia/security del contador si ya hay fila en
       * `generacionglobalnvlrolesconfigs`; si no, el NVL sigue apareciendo en el select.
       */
      const sortedExisting = getSortedNvlGlobales(nvlGlobalListData);
      const regs = nvlSequenceState?.registros ?? [];
      const regByParentId = new Map<string, (typeof regs)[number]>();
      for (const reg of regs) {
        if (reg.estado === false) continue;
        const pid = String(reg.nvlGeneracionGlobal || '').trim();
        if (pid && !regByParentId.has(pid)) regByParentId.set(pid, reg);
      }

      const parametrizados: NvlGlobalItem[] = sortedExisting.map((parent) => {
        const id = String(parent?.iud || parent?._id || '').trim();
        const reg = id ? regByParentId.get(id) : undefined;
        if (!reg) return parent;
        const seq = Number(reg.secuencia ?? 0);
        return {
          ...parent,
          orden: seq,
          secuencia: seq,
          securityPlatform:
            typeof reg.securityPlatform === 'boolean' ? reg.securityPlatform : parent.securityPlatform,
          configNvlGlobalId: String(reg._id || reg.iud || parent.configNvlGlobalId || ''),
        };
      });

      const parametrizadosOptionIds = new Set(
        parametrizados.map((row) => String(row?.iud || row?._id || '').trim()).filter(Boolean),
      );

      const nvlTrim = String(value || '').trim();
      const keyTrim = String(getField(eid, 'generation_tenant') || '').trim();
      const matchedParam = parametrizados.find(
        (row) =>
          String(row?.nvl ?? '').trim() === nvlTrim &&
          String(row?.generation_tenant ?? '').trim() === keyTrim,
      );
      /** Radix Select exige que `value` exista como SelectItem; si no, el trigger queda vacio. */
      const matchedIdRaw = matchedParam ? String(matchedParam.iud || matchedParam._id || '').trim() : '';
      const selectNvlControlled =
        matchedIdRaw && parametrizadosOptionIds.has(matchedIdRaw) ? matchedIdRaw : '__manual';

      const displaySeqRow =
        selectNvlControlled !== '__manual'
          ? parametrizados.find((item) => String(item?.iud || item?._id || '') === selectNvlControlled)
          : matchedParam;
      const secuenciaParametrizacion =
        displaySeqRow?.orden != null && String(displaySeqRow.orden).trim() !== ''
          ? Number(displaySeqRow.orden)
          : null;

      const applyExistingNvlToForm = (row: NvlGlobalItem): void => {
        const idRow = row?.iud || row?._id;
        setField(eid, 'nvl', String(row?.nvl ?? '').trim());
        setField(eid, 'generation_tenant', String(row?.generation_tenant ?? '').trim());
        setField(eid, 'nombre', String(row?.nombre ?? '').trim());
        setField(eid, 'descripcion', String(row?.descripcion ?? '').trim());
        if (row?.orden != null && String(row?.orden ?? '').trim() !== '') {
          setField(eid, 'orden', String(row?.orden ?? ''));
        }
        if (typeof row?.securityPlatform === 'boolean') {
          setField(eid, 'securityPlatform', row.securityPlatform ? 'true' : 'false');
        }
        if (idRow) {
          setField(eid, '__nvlSeleccionTemplate', String(idRow));
        }
      };

      return (
        <div className="space-y-1.5">
          <Select
            value={selectNvlControlled}
            onValueChange={(val) => {
              if (!val || val === '__manual') {
                setField(eid, '__nvlSeleccionTemplate', '');
                return;
              }
              const row = parametrizados.find((item) => String(item?.iud || item?._id || '') === val);
              if (row) applyExistingNvlToForm(row);
            }}
            disabled={nvlGlobalListLoading}
          >
            <SelectTrigger className="w-full">
              <SelectValue
                placeholder={
                  nvlGlobalListLoading
                    ? <Precarga variante="linea" mensaje="Cargando catalogo de niveles" />
                    : parametrizados.length === 0
                      ? 'Sin niveles en el catálogo. Pulsa «Actualizar lista» o abre Parametrizar.'
                      : 'Elige un NVL del catálogo (mismo listado que el modal) u otro / nuevo nivel'
                }
              />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="__manual">
                Otro / nuevo nivel (definelo con Parametrizar en la barra de acciones del formulario)
              </SelectItem>
              {parametrizados.map((item) => {
                const id = String(item?.iud || item?._id || '');
                if (!id) return null;
                const seq = item?.orden != null ? Number(item.orden) : null;
                return (
                  <SelectItem key={`p-${id}`} value={id}>
                    <span className="font-medium">NVL {String(item?.nvl ?? '?')}</span>
                    {seq != null && Number.isFinite(seq) ? (
                      <span className="text-muted-foreground"> · sec. {seq}</span>
                    ) : null}
                    {' · '}
                    <span className="font-mono text-xs text-muted-foreground">
                      {String(item?.generation_tenant ?? '') || '—'}
                    </span>
                    {item?.nombre ? (
                      <span className="text-muted-foreground"> — {String(item.nombre)}</span>
                    ) : null}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {secuenciaParametrizacion != null && Number.isFinite(secuenciaParametrizacion) ? (
              <>
                Contador en parametrización (secuencia){' '}
                <span className="font-semibold text-foreground">{secuenciaParametrizacion}</span>
                {canManageGlobalNvlState ? (
                  <>
                    {' '}
                    · Reintentos en flujo (límite del contador){' '}
                    <span className="font-semibold text-foreground">{currentRetryCount}</span>
                  </>
                ) : null}
              </>
            ) : (
              <>
                Listado = catálogo <code className="rounded bg-muted px-1 text-[11px]">generacionGlobalNvlRoles</code>
                (como en Parametrizar). La <span className="font-medium">secuencia</span> aparece cuando existe parametrización en{' '}
                <code className="rounded bg-muted px-1 text-[11px]">generacionglobalnvlrolesconfigs</code>.
                {canManageGlobalNvlState ? (
                  <>
                    {' '}
                    Reintentos en flujo (límite global){' '}
                    <span className="font-semibold text-foreground">{currentRetryCount}</span>.
                  </>
                ) : null}
              </>
            )}
          </p>
        </div>
      );
    }
    if ((eid === 'nvlg-crear' || eid === 'nvlg-modificar') && field.name === 'orden') {
      return (
        <div className="flex items-center gap-3">
          <Input
            value={value}
            type="number"
            readOnly
            className="bg-muted"
            placeholder={field.placeholder || 'Calculada por contador'}
          />
          <Button
            type="button"
            variant="outline"
            className="shrink-0 gap-2"
            onClick={() => void openNvlSequenceModal(eid)}
            disabled={nvlSequenceLoading}
          >
            {nvlSequenceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <List className="h-4 w-4" />}
            Validar secuencia
          </Button>
        </div>
      );
    }
    if (field.type === 'textarea') {
      return (
        <Textarea rows={4} value={value} placeholder={field.placeholder || ''} onChange={(e) => setField(eid, field.name, e.target.value)} />
      );
    }
    return (
      <Input value={value} type={field.type === 'number' ? 'number' : 'text'}
        placeholder={field.placeholder || `Ingresa ${field.label}`}
        readOnly={field.readOnly}
        className={field.readOnly ? 'bg-muted' : undefined}
        onChange={(e) => setField(eid, field.name, e.target.value)} />
    );
  };


  return (
    <>
      <CatalogoSecuenciaNvlDialog ctx={ctx} />

      <CatalogoNvlDialog ctx={ctx} />

      <CatalogoReintentosDialog ctx={ctx} />

      <CatalogoListaNvlEditDialog ctx={ctx} />

      <div className="flex h-full min-h-screen bg-muted">

      {/* ── SIDEBAR ─────────────────────────────────────────────── */}
      <CatalogoSidebar ctx={ctx} />

      {/* ── PANEL PRINCIPAL ─────────────────────────────────────── */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto p-6 space-y-5">

          {/* Breadcrumb */}
          <div>
            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
              <span className={SECTION_COLOR[selectedEndpoint.section]}>{SECTION_ICON[selectedEndpoint.section]}</span>
              <span>{SECTION_LABEL[selectedEndpoint.section]}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <MethodBadge method={selectedEndpoint.method} />
              <h1 className="text-2xl font-bold text-foreground">{selectedEndpoint.title}</h1>
              {selectedEndpoint.id === 'nvlg-crear' ? <NvlGlobalCrearHelpButton /> : null}
            </div>
          </div>

          {/* Info card */}
          <Card className="border-slate-200">
            <CardContent className="pt-4 pb-4 space-y-2">
              <code className="block rounded bg-muted px-3 py-2 text-xs text-foreground font-mono break-all">
                {selectedEndpoint.path}
              </code>
              <p className="text-sm text-muted-foreground">{selectedEndpoint.description}</p>
              {isSelectedEndpointBlocked && (
                <p className="text-sm font-medium text-warning">
                  Solo el scope `tenantSuperAdmin` del JWT puede guardar o ejecutar esta accion. `tenantGlobal` y `tenantCorporativo` quedan sin accion.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Formulario */}
          <Card className="border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-muted-foreground" />
                Parametros
              </CardTitle>
              {selectedEndpoint.fields.length === 0 && (
                <CardDescription>
                  Este endpoint no requiere parametros. Haz clic en Ejecutar para probarlo.
                </CardDescription>
              )}
            </CardHeader>

            {selectedEndpoint.fields.length > 0 && (
              <CardContent className="space-y-5">
                {(() => {
                  const pathFields = selectedEndpoint.fields.filter((f) => f.pathParam);
                  const bodyFields = selectedEndpoint.fields.filter((f) => !f.pathParam && !f.header);
                  return (
                    <>
                      {pathFields.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Path params</span>
                            <Separator className="flex-1" />
                          </div>
                          {pathFields.map((field) => (
                            <FieldRow key={field.name} field={field}
                              value={getField(selectedEndpoint.id, field.name)}
                              onChange={(v) => setField(selectedEndpoint.id, field.name, v)}
                              renderField={() => renderField(field, selectedEndpoint.id)} />
                          ))}
                        </div>
                      )}
                      {bodyFields.length > 0 && (
                        <div className="space-y-4">
                          {pathFields.length > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Body</span>
                              <Separator className="flex-1" />
                            </div>
                          )}
                          {bodyFields.map((field) => (
                            <FieldRow key={field.name} field={field}
                              value={getField(selectedEndpoint.id, field.name)}
                              onChange={(v) => setField(selectedEndpoint.id, field.name, v)}
                              renderField={() => renderField(field, selectedEndpoint.id)} />
                          ))}
                        </div>
                      )}
                      {selectedEndpoint.id === 'nvlg-crear' && (
                        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-muted/80 px-3 py-3">
                          {canManageGlobalNvlState ? (
                            <Button
                              type="button"
                              variant="outline"
                              className="shrink-0 gap-2"
                              onClick={() => void openRetryModal('nvlg-crear')}
                              disabled={retryModalLoading}
                            >
                              <Settings2 className="h-4 w-4" />
                              Reintentos
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="outline"
                            className="shrink-0 gap-2"
                            onClick={() => void openNvlModal('nvlg-crear')}
                            disabled={nvlModalLoading || !canManageGlobalNvlState}
                          >
                            {nvlModalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                            Parametrizar
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="shrink-0 gap-1 text-xs"
                            onClick={() => void fetchNvlGlobalList()}
                            disabled={nvlGlobalListLoading}
                          >
                            {nvlGlobalListLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                            Actualizar lista (GET catalogo)
                          </Button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </CardContent>
            )}
          </Card>

          {/* Acciones */}
          <div className="flex items-center gap-3">
            <Button onClick={() => void handleRun(selectedEndpoint)} disabled={isRunning || isSelectedEndpointBlocked} className="gap-2">
              {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {isRunning ? 'Ejecutando...' : selectedEndpoint.id === 'dom-actualizar' ? 'Guardar cambios' : 'Ejecutar'}
            </Button>
            <Button variant="outline" onClick={() => handleClean(selectedEndpoint.id)} disabled={isRunning} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Limpiar
            </Button>
          </div>

          {/* Resultado */}
          {(resultText || isRunning || (selectedEndpoint.id === 'nvlg-listar' && nvlGlobalListData.length > 0)) && (
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-foreground">Respuesta</CardTitle>
              </CardHeader>
              <CardContent>
                {isRunning ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Ejecutando solicitud...
                  </div>
                ) : selectedEndpoint.id === 'nvlg-listar' ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-muted px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">Tabla de niveles globales</p>
                        <p className="text-xs text-muted-foreground">Vista estetica del catalogo base y su relacion con la parametrizacion hija.</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="bg-card">
                          {nvlGlobalListData.length} registros
                        </Badge>
                        <Button type="button" variant="outline" size="sm" onClick={() => void fetchNvlGlobalList()} disabled={nvlGlobalListLoading}>
                          {nvlGlobalListLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-card">
                      <div className="grid grid-cols-2 gap-0 bg-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        <div className="px-4 py-3">Resumen del nivel</div>
                        <div className="px-4 py-3 text-left lg:text-right">Estado y acciones</div>
                      </div>
                      <div className="divide-y divide-slate-200 bg-card">
                        {nvlGlobalListData.map((item) => {
                          const itemId = String(item?.iud || item?._id || '');
                          const busy = nvlGlobalActionId === itemId;
                          return (
                            <div
                              key={itemId || `${item?.nvl}-${item?.generation_tenant}`}
                              className="grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.95fr)]"
                            >
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge variant="outline" className="bg-card">NVL {String(item?.nvl ?? '-')}</Badge>
                                  <Badge variant="secondary">Secuencia #{Number(item?.secuencia ?? item?.orden ?? 0)}</Badge>
                                  <Badge variant={item?.estado === false ? 'secondary' : 'default'}>
                                    {item?.estado === false ? 'Inactivo' : 'Activo'}
                                  </Badge>
                                </div>
                                <div className="rounded-xl border border-slate-200 bg-muted px-4 py-3">
                                  <div className="flex flex-col gap-1">
                                    <p className="text-base font-semibold text-foreground">{String(item?.nombre ?? 'Sin nombre')}</p>
                                    <p className="font-mono text-xs text-muted-foreground">{String(item?.generation_tenant ?? 'SIN-CLAVE')}</p>
                                    <p className="text-sm text-muted-foreground">{String(item?.descripcion ?? 'Sin descripcion')}</p>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-3 rounded-2xl border border-slate-200 bg-gradient-to-br from-background to-slate-50 p-4">
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <div className="rounded-xl border border-slate-200 bg-card px-3 py-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Acceso libre</p>
                                    <p className={`mt-2 text-sm font-semibold ${item?.securityPlatform ? 'text-success' : 'text-warning'}`}>
                                      {item?.securityPlatform ? 'true' : 'false'}
                                    </p>
                                  </div>
                                  <div className="rounded-xl border border-slate-200 bg-card px-3 py-3">
                                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Registro</p>
                                    <p className="mt-2 break-all text-xs text-muted-foreground">{itemId || 'Sin id'}</p>
                                  </div>
                                </div>
                                <div className="border-t border-slate-200 pt-3">
                                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Acciones disponibles</p>
                                  {canManageGlobalNvlState ? (
                                    <div className="flex flex-wrap gap-2">
                                      <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => openNvlListEditModal(item)} disabled={busy}>
                                        <Pencil className="h-3.5 w-3.5" />
                                        Update
                                      </Button>
                                      <Button type="button" variant="outline" size="sm" onClick={() => void handleDeactivateNvlGlobal(item)} disabled={busy || item?.estado === false}>
                                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Desactivar'}
                                      </Button>
                                      <Button type="button" variant="outline" size="sm" className="gap-1 text-destructive" onClick={() => void handleDeleteNvlGlobal(item)} disabled={busy}>
                                        <Trash2 className="h-3.5 w-3.5" />
                                        Eliminar
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="rounded-lg border border-dashed border-slate-200 bg-muted px-3 py-2 text-xs text-muted-foreground">
                                      Sin acciones para este scope
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {!nvlGlobalListData.length ? (
                          <div className="px-4 py-6 text-sm text-muted-foreground">No hay niveles globales para mostrar.</div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : resultText ? (
                  <pre className="overflow-auto rounded bg-button text-muted-foreground p-4 text-xs font-mono leading-relaxed max-h-[400px] whitespace-pre-wrap break-words">
                    {resultText}
                  </pre>
                ) : null}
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
