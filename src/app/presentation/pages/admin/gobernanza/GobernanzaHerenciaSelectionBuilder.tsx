import React from 'react';
import { Button } from '@/components/ui/button';
import { GOVERNANCE_PERMISSIONS_ACTION_IDS, GovernedButton } from '@/app/presentation/actions';
import { Input } from '@/components/ui/input';
import { Loader2, RefreshCw } from 'lucide-react';
import type { NodoVistaModelo, SuiteModelo } from '@/app/services/gobernanza/arbolSeleccionVistasService';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import { DiosReglaRecursosJerarquiaPanel } from './DiosReglaRecursosJerarquiaPanel';
import { useHerenciaSelectionBuilder } from './hooks/useHerenciaSelectionBuilder';

/** Selector de vistas y acciones de un endpoint de gobernanza (solo presentación). */
export const GobernanzaHerenciaSelectionBuilder: React.FC<{ endpoint: EndpointSpec }> = ({ endpoint }) => {
  const {
    selected, vistasCatalogo, accionesCatalogo, soloConsultaReglasGlobales, esCorporativo, busquedaTexto,
    hayBusqueda, permAdminGlobalUx, reglasHerenciaSyncBusy, loadingData, estadoSinVistas, panelVistas,
    seleccionado, seleccionarTodas, limpiarSeleccion, buscarVista, sincronizar, recargarDatos, marcar,
    cambiarSeleccionVistas, alternarModulo,
  } = useHerenciaSelectionBuilder(endpoint);

  const renderNodo = (nodo: NodoVistaModelo): React.ReactNode => (
    <div key={nodo.id} style={{ paddingLeft: nodo.profundidad * 12 }}>
      {nodo.seleccionable ? (
        <label className={`flex items-start gap-2 rounded px-1.5 py-1 text-xs border-l-2 ${soloConsultaReglasGlobales ? 'opacity-90' : 'cursor-pointer hover:bg-muted/50'} ${nodo.esSubFormulario ? 'border-border' : 'border-input'}`}>
          <input
            type="checkbox"
            className="mt-0.5 shrink-0 accent-success"
            checked={seleccionado('vistas', nodo.id)}
            disabled={soloConsultaReglasGlobales}
            onChange={(e) => marcar('vistas', nodo.id, e.target.checked)}
          />
          <span className="flex flex-wrap items-center gap-1 leading-tight">
            {nodo.esSubFormulario && (
              <span className="rounded bg-muted px-1 text-[10px] font-medium text-muted-foreground">Sub</span>
            )}
            <span className={nodo.esSubFormulario ? 'text-muted-foreground' : 'text-foreground font-medium'}>{nodo.nombre}</span>
            {nodo.path && <span className="text-muted-foreground/90">({nodo.path})</span>}
            {!nodo.enCatalogo && <span className="text-foreground">[fuera de regla]</span>}
          </span>
        </label>
      ) : (
        <p className="mt-1 mb-0.5 rounded border-l-2 border-info/30 bg-info/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-info">
          {nodo.nombre}
        </p>
      )}
      {nodo.hijos.map(renderNodo)}
    </div>
  );

  // Jerarquía módulo → formularios de una suite
  const renderSuiteTree = (suite: SuiteModelo, mostrarEncabezado: boolean) => (
    <div key={suite.clave} className="mb-2">
      {mostrarEncabezado && (
        <div className="mb-2 flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-1.5">
          <span className="text-[11px] font-bold uppercase tracking-widest text-foreground">{suite.nombre}</span>
          <span
            className="ml-auto rounded-full bg-success/20 px-2 py-0.5 text-[10px] font-semibold text-foreground"
            title="Marcadas en formulario / vistas del catálogo asignadas a esta suite (por id o path en árbol de rutas)"
          >
            {suite.parametrizadas}/{suite.total}
          </span>
        </div>
      )}
      <div className="space-y-1">
        {suite.modulos.map((modulo) => (
          <div key={modulo.clave} className="rounded-md border border-success/20 bg-card">
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-foreground hover:bg-success/10"
              onClick={() => alternarModulo(modulo)}
            >
              <span>{modulo.nombre}</span>
              <span className="text-muted-foreground/90 font-normal">{modulo.marcadas}/{modulo.total} {modulo.expandido ? '▲' : '▼'}</span>
            </button>
            {modulo.expandido && (
              <div className="border-t border-success/10 p-1.5 space-y-0.5">
                {modulo.nodos.map(renderNodo)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderSinVistas = () => {
    if (estadoSinVistas === 'sinTenant') {
      return (
        <div className="rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
          Selecciona un SuperAdmin con regla parametrizada o un tenant global en tu alcance JWT.
        </div>
      );
    }
    if (estadoSinVistas === 'sinRegla') {
      return (
        <div className="rounded-md border border-warning/20 bg-warning/10 p-3 text-xs text-foreground">
          Elige la regla (x-regla-id) del tenant para ver vistas y permisos actuales.
        </div>
      );
    }
    if (estadoSinVistas === 'calculando') {
      return (
        <div className="rounded-md border border-info/20 bg-info/10 p-3 text-xs text-info flex items-center gap-2">
          <Loader2 className="h-3 w-3 animate-spin shrink-0" />
          Calculando vistas y delta de la regla seleccionada…
        </div>
      );
    }
    return (
      <div className="rounded-md border border-warning/20 bg-warning/10 p-3 text-xs text-foreground">
        No hay vistas resueltas para este tenant en el catalogo actual.
        <Button className="ml-2 h-7 px-2 text-xs" type="button" variant="outline" onClick={recargarDatos} disabled={loadingData}>
          Recargar datos
        </Button>
      </div>
    );
  };

  const renderCasilla = (vista: { id: string; label: string; path?: string }) => (
    <>
      <input
        type="checkbox"
        className="accent-success"
        checked={seleccionado('vistas', vista.id)}
        onChange={(e) => marcar('vistas', vista.id, e.target.checked)}
      />
      <span>
        {vista.label}{' '}
        {vista.path ? (
          <span className="text-muted-foreground">({vista.path})</span>
        ) : null}
      </span>
    </>
  );

  const renderPanelVistas = () => {
    if (!panelVistas) return null;

    if (panelVistas.modo === 'suite') {
      return (
        <>
          <p className="mb-2 text-xs font-semibold text-foreground">
            Vistas ({panelVistas.marcadas}/{panelVistas.total}) - {panelVistas.nombreSuite}
          </p>
          <div className="max-h-64 overflow-auto space-y-1">
            {panelVistas.suite ? renderSuiteTree(panelVistas.suite, false) : <p className="text-xs text-muted-foreground px-2">Esta suite no tiene módulos disponibles.</p>}
          </div>
        </>
      );
    }

    if (panelVistas.modo === 'plana') {
      return (
        <>
          <p className="mb-2 text-xs font-semibold text-foreground">Vistas ({selected.vistas.length}/{vistasCatalogo.length})</p>
          <div className="max-h-40 overflow-auto rounded-md border border-input bg-card p-2">
            {panelVistas.vistas.map((vista) => (
              <label key={vista.id} className={`mb-1 flex items-center gap-2 text-sm ${soloConsultaReglasGlobales ? '' : 'cursor-pointer'}`}>
                <input
                  type="checkbox"
                  checked={seleccionado('vistas', vista.id)}
                  disabled={soloConsultaReglasGlobales}
                  onChange={(e) => marcar('vistas', vista.id, e.target.checked)}
                />
                <span>{vista.label} {vista.path ? `(${vista.path})` : ''}</span>
              </label>
            ))}
            {!panelVistas.vistas.length && (
              <p className="text-xs text-muted-foreground">Sin vistas para la busqueda actual.</p>
            )}
          </div>
        </>
      );
    }

    const { vistasSinCatResueltas, totalSinFilaCatalogo, huerfanosVisibles, huerfanosMarcados } = panelVistas;
    return (
      <>
        <p className="mb-2 text-xs font-semibold text-foreground">
          Vistas ({panelVistas.marcadas}/{panelVistas.total})
          {panelVistas.usarJerarquiaCounterPermAdmin
            ? ' - jerarquía countertiponodorutas'
            : ' - Todas las suites'}
        </p>
        {panelVistas.usarJerarquiaCounterPermAdmin ? (
          <div className="max-h-72 overflow-y-auto rounded-md border border-border/80 bg-card px-2 py-1">
            <DiosReglaRecursosJerarquiaPanel
              tree={panelVistas.counterTree}
              flatFallback={panelVistas.counterFlat}
              seleccionados={selected.vistas}
              onChangeSeleccion={cambiarSeleccionVistas}
              disabled={esCorporativo}
              loading={panelVistas.counterLoading}
              search={busquedaTexto}
            />
          </div>
        ) : (
          <div className="max-h-72 overflow-auto space-y-2">
            {panelVistas.suites.map((suite) => renderSuiteTree(suite, true))}
          </div>
        )}
        {panelVistas.arbolSinCheckboxes ? (
          <div className="max-h-72 overflow-auto rounded-md border border-input bg-card p-2">
            {panelVistas.catalogoVisible.map((vista) => (
              <label key={vista.id} className="mb-1 flex cursor-pointer items-center gap-2 text-sm">
                {renderCasilla(vista)}
              </label>
            ))}
          </div>
        ) : null}
        {panelVistas.mostrarHuerfanos ? (
          <div className="mt-2 rounded-md border border-warning/20 bg-warning/90 p-2">
            <p className="mb-2 text-[11px] font-semibold text-foreground">
              Vistas del catálogo (regla/herencia) aún sin nodo en el árbol de suites — puedes marcarlas aquí
              {' '}
              (
              {huerfanosMarcados}
              /
              {huerfanosVisibles.length}
              {' '}
              parametrizadas
              )
            </p>
            <div className="max-h-40 space-y-1 overflow-auto">
              {huerfanosVisibles.map((vista) => (
                <label
                  key={vista.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-warning/80"
                >
                  {renderCasilla(vista)}
                </label>
              ))}
            </div>
          </div>
        ) : null}
        {endpoint.id === 'perm-usuario-tenant-global' && vistasSinCatResueltas.length > 0 ? (
          <div className="mt-2 rounded-md border border-destructive/20 bg-destructive/90 p-2">
            <p className="mb-2 text-[11px] font-semibold text-destructive">
              Vistas en herencia no incluidas en el catálogo del formulario ({vistasSinCatResueltas.length}
              {hayBusqueda && totalSinFilaCatalogo !== vistasSinCatResueltas.length
                ? ` de ${totalSinFilaCatalogo}`
                : ''}
              ) — nombre/path desde GET vistas y árbol listarRutas (seguridad) cuando existen.
            </p>
            <div className="max-h-36 space-y-1 overflow-auto">
              {vistasSinCatResueltas.map((meta) => (
                <label
                  key={meta.id}
                  className="flex cursor-pointer items-start gap-2 rounded px-1 py-0.5 text-xs hover:bg-destructive/80"
                >
                  <input
                    type="checkbox"
                    className="accent-destructive mt-0.5 shrink-0"
                    checked={seleccionado('vistas', meta.id)}
                    onChange={(e) => marcar('vistas', meta.id, e.target.checked)}
                  />
                  <span className="min-w-0 leading-snug text-destructive">
                    {!meta.sinRutaSeguridad ? (
                      <>
                        <span className="font-medium text-foreground">{meta.label}</span>
                        {meta.path ? (
                          <span className="text-muted-foreground"> ({meta.path})</span>
                        ) : null}
                        <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                          id · {meta.id}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-mono text-[11px] font-medium text-foreground">{meta.id}</span>
                        <span className="mt-0.5 block text-[10px] text-foreground">
                          No aparece en vistas/contexto ni en el árbol de rutas cargado — sincroniza «Recargar datos» o quita el permiso si el id es obsoleto.
                        </span>
                      </>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </>
    );
  };

  return (
    <div className="rounded-xl border border-success/10 bg-card/80 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-foreground">
          {soloConsultaReglasGlobales
            ? 'Vistas y permisos parametrizados en tu rama (solo consulta)'
            : 'Elige la vista que quieres cambiarle los permisos'}
        </p>
        <div className="flex flex-1 flex-wrap justify-end gap-2">
          <Input
            className="h-8 min-w-[180px] max-w-xs bg-card text-xs"
            value={busquedaTexto}
            onChange={(e) => buscarVista(e.target.value)}
            placeholder="Buscar vista, ruta o componente"
          />
          <GovernedButton
            actionId={GOVERNANCE_PERMISSIONS_ACTION_IDS.SYNC_RULES_INHERITANCE}
            type="button"
            size="sm"
            variant="outline"
            disabled={esCorporativo || soloConsultaReglasGlobales}
            title={esCorporativo ? 'Sin permisos para esta acción' : 'Seleccionar todas las vistas'}
            onClick={seleccionarTodas}
          >
            Todas
          </GovernedButton>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={soloConsultaReglasGlobales}
            onClick={limpiarSeleccion}
          >
            Limpiar
          </Button>
        </div>
      </div>
      {permAdminGlobalUx ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 border-t border-success/80 pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="border-border bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
            disabled={reglasHerenciaSyncBusy}
            title={
              esCorporativo
                ? 'Sin permisos para esta acción'
                : 'Vuelve a leer reglas del servidor y aplica la herencia al formulario'
            }
            onClick={sincronizar}
          >
            {reglasHerenciaSyncBusy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Sincronizar rutas y ver cambios
          </Button>
          <p className="max-w-xl text-[11px] leading-snug text-muted-foreground">
            DIOS raíz incorpora las rutas activas. Los demás tenant muestran diferencias para parametrizarlas según su regla.
          </p>
        </div>
      ) : null}
      {!vistasCatalogo.length ? (
        renderSinVistas()
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            {renderPanelVistas()}
          </div>
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="mb-2 text-xs font-semibold text-foreground">Acciones ({selected.acciones.length}/{accionesCatalogo.length})</p>
            <div className="max-h-40 overflow-auto rounded-md border border-input bg-card p-2">
              {accionesCatalogo.map((accion) => (
                <label key={accion.id} className={`mb-1 flex items-center gap-2 text-sm ${soloConsultaReglasGlobales ? '' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    checked={seleccionado('acciones', accion.id)}
                    disabled={soloConsultaReglasGlobales}
                    onChange={(e) => marcar('acciones', accion.id, e.target.checked)}
                  />
                  <span>{accion.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
