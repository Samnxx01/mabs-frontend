import Precarga from '@/app/presentation/components/common/Precarga';
import type { AuditoriaFormSpec } from './AuditoriaFormSlot';
import React, { lazy, Suspense } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import type { GobernanzaEndpointCapabilities } from './gobernanzaEndpointCapabilities';
import { GobernanzaModuloAccionesGrid } from './GobernanzaModuloAccionesGrid';
import { GobernanzaModuloInlinePanel } from './GobernanzaModuloInlinePanel';
import { GobernanzaModuloMenuTabs } from './GobernanzaModuloMenuTabs';
const GobernanzaModuloConfigView = lazy(() => import('./GobernanzaModuloConfigView'));
import { GobernanzaModuloParametrizarButton } from './GobernanzaModuloParametrizarButton';
import { useGobernanzaModuloOperativo } from './hooks/useGobernanzaModuloOperativo';
import type { ParametrosGobernanzaModuloMenuState } from './useParametrosGobernanzaModuloMenu';

export type GobernanzaModuloDinamicoVariant = 'config' | 'operational';

/** `tabs` = Inventario operativo; `grid` = ConfigInventario; `inventario` = config grid dentro de Card. */
export type GobernanzaModuloMenuLayout = 'tabs' | 'grid' | 'inventario';

export type GobernanzaModuloDinamicoProps = {
  variant?: GobernanzaModuloDinamicoVariant;
  menuLayout?: GobernanzaModuloMenuLayout;
  menuState?: ParametrosGobernanzaModuloMenuState | null;
  renderForm?: (endpoint: EndpointSpec) => React.ReactNode;
  getCapabilities?: (endpoint: EndpointSpec) => GobernanzaEndpointCapabilities;
  /** Auditoría del registro del formulario (reglas, herencias…); se muestra bajo «Ayuda». */
  getAuditoria?: (endpoint: EndpointSpec) => AuditoriaFormSpec | null;
  paginaComponent?: string;
  className?: string;
  /** Un formulario en la ruta actual: sin pestañas, solo el panel del formulario. */
  hideTabsWhenSingleForm?: boolean;
  menuOnly?: boolean;
  /** Oculta título/subtítulo encima de las pestañas (hub PermisosGlobal). */
  hideSubmenuHeader?: boolean;
  /** Oculta botón «Parametrizar menú» (hubs TenantSuperAdmin, ReglasTenant, etc.). */
  hideParametrizarMenu?: boolean;
};

/** Errores de parametrización del formulario activo; no pinta nada si la validación es correcta. */
function AvisoValidacion({ validacion }: { validacion: { ok: boolean; mensajes: string[] } }): React.ReactElement | null {
  if (validacion.ok || validacion.mensajes.length === 0) return null;
  return (
    <Alert variant="destructive">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Validación del módulo</AlertTitle>
      <AlertDescription>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {validacion.mensajes.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

function GobernanzaModuloOperational({
  menuState,
  renderForm,
  getCapabilities,
  getAuditoria,
  paginaComponent = 'ParametrosGobernanza',
  menuLayout = 'tabs',
  className,
  hideTabsWhenSingleForm = false,
  menuOnly = false,
  hideSubmenuHeader = false,
  hideParametrizarMenu = false,
}: Required<Pick<GobernanzaModuloDinamicoProps, 'renderForm' | 'getCapabilities'>> & {
  menuState: NonNullable<ParametrosGobernanzaModuloMenuState>;
  getAuditoria?: GobernanzaModuloDinamicoProps['getAuditoria'];
  paginaComponent?: string;
  menuLayout?: GobernanzaModuloMenuLayout;
  className?: string;
  hideTabsWhenSingleForm?: boolean;
  menuOnly?: boolean;
  hideSubmenuHeader?: boolean;
  hideParametrizarMenu?: boolean;
}): React.ReactElement {
  const {
    config,
    menuLoading,
    menuError,
    menuDesdeApi,
    menuAcciones,
    endpoints,
    activeActionId,
    activeEndpoint,
    setActiveActionId,
    refreshMenu,
  } = menuState;
  const {
    moduloSlug,
    menuPathInicial,
    menuTabs,
    accionesGridConScope,
    validacion,
    validarAccion,
    mensajeSinAcciones,
  } = useGobernanzaModuloOperativo({ menuState, getCapabilities, paginaComponent, hideParametrizarMenu });

  const showParametrizarMenu =
    !hideParametrizarMenu && config.section !== 'permisos' && config.section !== 'reglas';

  const parametrizarAction = showParametrizarMenu && moduloSlug ? (
    <GobernanzaModuloParametrizarButton
      moduloSlug={moduloSlug}
      menuPathInicial={menuPathInicial}
      onMenuRefresh={refreshMenu}
      size="sm"
      className="w-full shrink-0 justify-center sm:w-auto"
    />
  ) : null;

  const parametrizarToolbar = parametrizarAction ? (
    <div className="flex flex-wrap items-center justify-end gap-2">{parametrizarAction}</div>
  ) : null;

  const parametrizarConTabs = parametrizarAction ? (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0 flex-1 overflow-x-auto">
        <GobernanzaModuloMenuTabs
          tabs={menuTabs}
          activeActionId={activeActionId}
          onActionChange={setActiveActionId}
          loading={menuLoading}
        />
      </div>
      <div className="flex shrink-0 justify-end">{parametrizarAction}</div>
    </div>
  ) : (
    <GobernanzaModuloMenuTabs
      tabs={menuTabs}
      activeActionId={activeActionId}
      onActionChange={setActiveActionId}
      loading={menuLoading}
    />
  );

  if (mensajeSinAcciones !== null) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Sin acciones parametrizadas</AlertTitle>
        <AlertDescription className="space-y-2">
          <span className="block">
            {mensajeSinAcciones}
          </span>
          {!menuError ? (
            showParametrizarMenu ? (
              <span className="block space-y-2 text-xs">
                <span className="block">
                  1. Pulsa «Parametrizar menú», elige una ruta de rutasSeguridad con componente asignado,
                  selecciona acciones y guarda.
                </span>
                <span className="block">
                  2. Pulsa «Actualizar» para recargar el menú desde la base de datos.
                </span>
                {parametrizarToolbar}
              </span>
            ) : (
              <span className="block text-xs">
                Publica formularios desde ConfigGobernanza y pulsa «Actualizar» para recargar el menú.
              </span>
            )
          ) : null}
          {refreshMenu ? (
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => void refreshMenu()}
            >
              Reintentar
            </button>
          ) : null}
        </AlertDescription>
      </Alert>
    );
  }

  const showGrid = menuLayout === 'grid';
  const showTabs = menuLayout === 'tabs' || menuLayout === 'inventario';
  const soloFormularioEnRuta =
    hideTabsWhenSingleForm && !menuLoading && endpoints.length <= 1 && Boolean(activeEndpoint);

  const renderPanelFormulario = (endpoint: EndpointSpec, validacionTab: typeof validacion) => {
    if (!endpoint || validacionTab.bloquearRender) {
      return (
        <div className="space-y-3">
          <AvisoValidacion validacion={validacionTab} />
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            Corrige la parametrización del menú para continuar.
          </p>
        </div>
      );
    }
    return (
      <GobernanzaModuloInlinePanel
        endpoint={endpoint}
        capabilities={getCapabilities(endpoint)}
        variant="operational"
        copyDesdeConfig={menuDesdeApi}
        auditoria={getAuditoria ? getAuditoria(endpoint) : null}
      >
        {renderForm(endpoint)}
      </GobernanzaModuloInlinePanel>
    );
  };

  const panelFormulario =
    activeEndpoint && !validacion.bloquearRender ? (
      renderPanelFormulario(activeEndpoint, validacion)
    ) : menuLoading ? (
      <Precarga variante="seccion" mensaje="Cargando formulario" />
    ) : validacion.bloquearRender ? (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Corrige la parametrización del menú para continuar.
      </p>
    ) : (
      <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        Selecciona una pestaña para continuar.
      </p>
    );

  if (soloFormularioEnRuta) {
    return (
      <div className={className ?? 'space-y-4'} data-gobernanza-modulo={config.slug}>
        {parametrizarToolbar}
        <AvisoValidacion validacion={validacion} />
        {panelFormulario}
      </div>
    );
  }

  return (
    <div className={className ?? 'space-y-4'} data-gobernanza-modulo={config.slug}>
      {!menuLoading && menuTabs.length === 0 ? (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Sin pestañas parametrizadas</AlertTitle>
          <AlertDescription className="space-y-2">
            <span className="block">
              Autoriza o parametriza formularios de gobernanza para construir este menú dinámicamente.
            </span>
            {parametrizarToolbar}
          </AlertDescription>
        </Alert>
      ) : null}

      {showGrid ? (
        <>
          <Card>
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <CardTitle>{config.submenuTitle || config.label}</CardTitle>
                <CardDescription>{config.submenuHint || config.description}</CardDescription>
              </div>
              {parametrizarToolbar}
            </CardHeader>
            <CardContent>
              <GobernanzaModuloAccionesGrid
                items={accionesGridConScope}
                activeActionId={activeActionId}
                onAbrir={setActiveActionId}
                loading={menuLoading}
              />
            </CardContent>
          </Card>
          {!menuOnly && activeActionId ? (
            <div className="space-y-4" data-gobernanza-modulo-formulario={activeActionId}>
              <AvisoValidacion validacion={validacion} />
              {panelFormulario}
            </div>
          ) : null}
        </>
      ) : null}

      {showTabs && menuTabs.length > 0 ? (
        <Tabs
          value={activeActionId || undefined}
          onValueChange={setActiveActionId}
          className="space-y-4"
        >
          {config.submenuTitle && !menuOnly && !hideSubmenuHeader ? (
            <p className="text-sm font-semibold text-foreground">{config.submenuTitle}</p>
          ) : null}
          {config.submenuHint && !menuOnly && !hideSubmenuHeader ? (
            <p className="text-xs text-muted-foreground">{config.submenuHint}</p>
          ) : null}
          {parametrizarConTabs}

          {!menuOnly ? <AvisoValidacion validacion={validacion} /> : null}

          {!menuOnly && endpoints.map((endpoint) => {
            const accionTab = menuAcciones?.find((a) => a.id === endpoint.id) ?? null;
            const endpointParaFormulario =
              activeActionId === endpoint.id && activeEndpoint ? activeEndpoint : endpoint;
            const validacionTab = validarAccion(accionTab, endpointParaFormulario);
            return (
              <TabsContent key={endpoint.id} value={endpoint.id} className="mt-0 space-y-4">
                {activeActionId === endpoint.id
                  ? renderPanelFormulario(endpointParaFormulario, validacionTab)
                  : null}
              </TabsContent>
            );
          })}
        </Tabs>
      ) : null}
    </div>
  );
}

export function GobernanzaModuloDinamico({
  variant = 'config',
  menuLayout = 'tabs',
  menuState,
  renderForm,
  getCapabilities,
  getAuditoria,
  paginaComponent,
  className,
  hideTabsWhenSingleForm = false,
  menuOnly = false,
  hideSubmenuHeader = false,
  hideParametrizarMenu = false,
}: GobernanzaModuloDinamicoProps): React.ReactElement {
  if (variant === 'config') {
    return (
      <Suspense fallback={<Precarga variante="seccion" mensaje="Cargando configuración" />}>
        <GobernanzaModuloConfigView className={className} />
      </Suspense>
    );
  }

  if (!menuState || !renderForm || !getCapabilities) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
        Flujo operativo: requiere menuState, renderForm y getCapabilities desde ParametrosGobernanza.
      </p>
    );
  }

  return (
    <GobernanzaModuloOperational
      menuState={menuState}
      renderForm={renderForm}
      getCapabilities={getCapabilities}
      getAuditoria={getAuditoria}
      paginaComponent={paginaComponent}
      menuLayout={menuLayout}
      className={className}
      hideTabsWhenSingleForm={hideTabsWhenSingleForm}
      menuOnly={menuOnly}
      hideSubmenuHeader={hideSubmenuHeader}
      hideParametrizarMenu={hideParametrizarMenu}
    />
  );
}

export default function GobernanzaModuloDinamicoPage(): React.ReactElement {
  return (
    <div className="space-y-6 p-4 md:p-6">
      <GobernanzaModuloDinamico variant="config" />
    </div>
  );
}
