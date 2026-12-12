import Precarga from '@/app/presentation/components/common/Precarga';
import { createElement, type ReactElement } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useParametrizacionCorporativa } from './hooks/useParametrizacionCorporativa';
import { resolveEmpresasTabComponent, headerStyle } from './hooks/parametrizacionCorporativaTipos';

function EmpresasTabPanel({ formularioComponent }: { formularioComponent: string }): ReactElement {
  const Component = resolveEmpresasTabComponent(formularioComponent);
  if (!Component) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        Componente no disponible: <code className="font-mono">{formularioComponent}</code>
      </div>
    );
  }
  // createElement evita declarar un componente en el render: el componente sale de un registro fijo por clave.
  return createElement(Component);
}


export default function ParametrizacionCorporativa() {
  const {
    visibleTabs,
    activeTabConfig,
    handleTabChange,
    loading,
    loadError,
    activeTab,
    hubTitle,
    hubDescription,
  } = useParametrizacionCorporativa();

  if (loading) {
    return <Precarga mensaje="Cargando parametrización corporativa" />;
  }

  if (loadError || !visibleTabs.length) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/80 p-6 text-sm text-muted-foreground">
        {loadError
          ? loadError
          : 'Sin parametrización publicada para tipo «empresas». Publica módulos en gobernanzaModuloConfigs (Parametrizar menú) antes de usar esta vista.'}
      </div>
    );
  }

  return (
    <section className="space-y-5">
      {(hubTitle || hubDescription) ? (
        <div
          className="rounded-2xl border border-l-4 border-border border-l-accent px-5 py-6 text-foreground shadow-sm"
          style={headerStyle}
        >
          {hubTitle ? (
            <>
              <p className="text-xs uppercase tracking-[0.22em] text-foreground/70">Parametrizacion</p>
              <h1 className="mt-2 text-2xl font-semibold">{hubTitle}</h1>
            </>
          ) : null}
          {hubDescription ? (
            <p className="mt-2 max-w-3xl text-sm text-foreground/80">{hubDescription}</p>
          ) : null}
        </div>
      ) : null}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <div className="flex w-full flex-col items-center">
          <TabsList className="mb-4 bg-card flex min-h-[88px] w-full max-w-[80vw] flex-wrap justify-center gap-2 md:min-h-[44px] md:max-w-[80%]">
            {visibleTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={tab.destructive ? 'text-destructive' : undefined}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {activeTabConfig?.path ? (
            <div className="mb-4 w-full max-w-[80vw] rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground md:max-w-[80%]">
              Ruta parametrizada: <span className="font-medium">{activeTabConfig.path}</span>
            </div>
          ) : null}
        </div>

        {visibleTabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <EmpresasTabPanel formularioComponent={tab.formularioComponent} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );

}
