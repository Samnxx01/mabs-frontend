import React from 'react';
import { LayoutGrid, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useInventarioFormulariosTenantModal } from './hooks/useInventarioFormulariosTenantModal';
import { InventarioParametrizacionMenuPanel } from './inventario-formularios-tenant/InventarioParametrizacionMenuPanel';
import { InventarioAutorizacionFormularioPanel } from './inventario-formularios-tenant/InventarioAutorizacionFormularioPanel';
import { InventarioFormulariosTenantModalProps } from './hooks/inventarioFormulariosTenantModalTipos';
export type { InventarioFormulariosTenantSavePayload, InventarioConfigModule, InventarioAutorizacionFocusTarjeta } from './hooks/inventarioFormulariosTenantModalTipos';

/** Payload logico enviado al endpoint de inventario (un solo PUT agregado en backend por ruta). */

export default function InventarioFormulariosTenantModal(props: InventarioFormulariosTenantModalProps): React.ReactElement {
  const { modules = [], showTrigger = true } = props;
  const {
    openParametrizacion,
    openAutorizacion,
    setOpenParametrizacion,
    setOpenAutorizacion,
    moduleRouteMatches,
    rutaContextoRow,
    tituloCatalogoParaContexto,
    moduloParametrizarInfo,
    moduloParametrizarTieneRuta,
    tarjetaSeleccionadaAutorizacion,
    tarjetaModuloActiva,
    refreshRamasSeleccionadas,
    aplicarAlcanceDesdeTarjetaConfig,
    usarSaMultiSelect,
    saIdsMarcados,
    filteredTarjetasConfigAuth,
    filteredRutas,
    filteredTenantGlobales,
    filteredTenantSuperAdmins,
    toggleSa,
    selectAllSaVisible,
    filteredUsuarios,
    rutaIdsMarcados,
    alcanceParametrizacionIds,
    alcanceParametrizacionLabel,
    mostrarSelectorSaEnAutorizacion,
    toggleRuta,
    toggleModuloParametrizar,
    toggleUsuario,
    toggleTenantGlobal,
    selectAllTenantGlobalVisible,
    selectAllSaArbolVisible,
    selectAllRutasVisible,
    selectAllUsuariosVisible,
    puedeGuardarParametrizacion,
    guardarParametrizacion,
    guardar,
    needleRutas,
    setNeedleRutas,
    needleSa,
    setNeedleSa,
    needleTenantGlobal,
    setNeedleTenantGlobal,
    needleUsuario,
    setNeedleUsuario,
    loading,
    saving,
    rows,
    selectedRutas,
    setSelectedRutas,
    tenantGlobales,
    tenantSuperAdmins,
    saArbolRama,
    jerarquiaSaCounters,
    usuarios,
    selectedUsuarios,
    seleccionSaId,
    selectedSaIds,
    setSelectedSaIds,
    selectedTenantGlobales,
    tarjetasConfig,
    selectedTarjetaConfigId,
    needleTarjetasConfig,
    setNeedleTarjetasConfig,
    esDios,
    meta,
    rutaContextoId,
    setRutaContextoId,
    moduloParametrizarPath,
  } = useInventarioFormulariosTenantModal(props);

  const panelParametrizacionMenu = (
    <InventarioParametrizacionMenuPanel moduleRouteMatches={moduleRouteMatches} moduloParametrizarInfo={moduloParametrizarInfo} moduloParametrizarTieneRuta={moduloParametrizarTieneRuta} tarjetaModuloActiva={tarjetaModuloActiva} filteredRutas={filteredRutas} alcanceParametrizacionIds={alcanceParametrizacionIds} alcanceParametrizacionLabel={alcanceParametrizacionLabel} toggleRuta={toggleRuta} toggleModuloParametrizar={toggleModuloParametrizar} selectAllRutasVisible={selectAllRutasVisible} needleRutas={needleRutas} setNeedleRutas={setNeedleRutas} loading={loading} rows={rows} selectedRutas={selectedRutas} setSelectedRutas={setSelectedRutas} esDios={esDios} meta={meta} rutaContextoId={rutaContextoId} setRutaContextoId={setRutaContextoId} moduloParametrizarPath={moduloParametrizarPath} modules={modules} />
  );


  const panelAutorizacionFormulario = (
    <InventarioAutorizacionFormularioPanel rutaContextoRow={rutaContextoRow} tituloCatalogoParaContexto={tituloCatalogoParaContexto} moduloParametrizarInfo={moduloParametrizarInfo} tarjetaSeleccionadaAutorizacion={tarjetaSeleccionadaAutorizacion} refreshRamasSeleccionadas={refreshRamasSeleccionadas} aplicarAlcanceDesdeTarjetaConfig={aplicarAlcanceDesdeTarjetaConfig} usarSaMultiSelect={usarSaMultiSelect} saIdsMarcados={saIdsMarcados} filteredTarjetasConfigAuth={filteredTarjetasConfigAuth} filteredTenantGlobales={filteredTenantGlobales} filteredTenantSuperAdmins={filteredTenantSuperAdmins} toggleSa={toggleSa} selectAllSaVisible={selectAllSaVisible} filteredUsuarios={filteredUsuarios} rutaIdsMarcados={rutaIdsMarcados} alcanceParametrizacionIds={alcanceParametrizacionIds} alcanceParametrizacionLabel={alcanceParametrizacionLabel} mostrarSelectorSaEnAutorizacion={mostrarSelectorSaEnAutorizacion} toggleUsuario={toggleUsuario} toggleTenantGlobal={toggleTenantGlobal} selectAllTenantGlobalVisible={selectAllTenantGlobalVisible} selectAllSaArbolVisible={selectAllSaArbolVisible} selectAllUsuariosVisible={selectAllUsuariosVisible} needleSa={needleSa} setNeedleSa={setNeedleSa} needleTenantGlobal={needleTenantGlobal} setNeedleTenantGlobal={setNeedleTenantGlobal} needleUsuario={needleUsuario} setNeedleUsuario={setNeedleUsuario} loading={loading} rows={rows} tenantGlobales={tenantGlobales} tenantSuperAdmins={tenantSuperAdmins} saArbolRama={saArbolRama} jerarquiaSaCounters={jerarquiaSaCounters} usuarios={usuarios} selectedUsuarios={selectedUsuarios} seleccionSaId={seleccionSaId} selectedSaIds={selectedSaIds} setSelectedSaIds={setSelectedSaIds} selectedTenantGlobales={selectedTenantGlobales} tarjetasConfig={tarjetasConfig} selectedTarjetaConfigId={selectedTarjetaConfigId} needleTarjetasConfig={needleTarjetasConfig} setNeedleTarjetasConfig={setNeedleTarjetasConfig} meta={meta} />
  );


  return (
    <>
      {showTrigger ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-2"
            onClick={() => setOpenParametrizacion(true)}
          >
            <LayoutGrid className="h-4 w-4" />
            Parametrizacion menu
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 gap-2"
            onClick={() => setOpenAutorizacion(true)}
          >
            <ShieldCheck className="h-4 w-4" />
            Autorizacion formulario
          </Button>
        </div>
      ) : null}

      <Dialog open={openParametrizacion} onOpenChange={setOpenParametrizacion}>
        <DialogContent className="flex max-h-[92vh] w-[min(96vw,42rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <DialogTitle className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              Parametrizacion menu
            </DialogTitle>
            <DialogDescription>
              Paso 1: guarda modulo + formularios en{' '}
              <code className="rounded bg-muted px-1 text-xs">PUT /api/inventario/config/tarjetas/parametrizacion</code>{' '}
              (coleccion inventarioconfigtarjetas). Paso 2: asigna usuarios en Autorizacion de formulario. Catalogo desde{' '}
              <code className="rounded bg-muted px-1 text-xs">GET /api/inventario/config/formularios-autorizacion/opciones</code>.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{panelParametrizacionMenu}</div>

          <DialogFooter className="shrink-0 flex flex-col gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {moduloParametrizarInfo ? (
                <>
                  Modulo: <span className="font-medium text-foreground">{moduloParametrizarInfo.title}</span>
                  {tarjetaModuloActiva?.id ? ' · tarjeta registrada' : ' · pendiente de guardar'}
                  {alcanceParametrizacionLabel ? ` · ${alcanceParametrizacionLabel}` : ''}
                </>
              ) : (
                'Marca el modulo de inventario a parametrizar.'
              )}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setOpenParametrizacion(false);
                  setOpenAutorizacion(true);
                }}
                disabled={saving}
              >
                Ir a autorizacion
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-border bg-background text-foreground"
                onClick={() => setOpenParametrizacion(false)}
                disabled={saving}
              >
                Cerrar
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={() => void guardarParametrizacion()}
                disabled={!puedeGuardarParametrizacion}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar parametrizacion'
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openAutorizacion} onOpenChange={setOpenAutorizacion}>
        <DialogContent className="flex max-h-[92vh] w-[min(96vw,48rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Autorizacion de formulario
            </DialogTitle>
            <DialogDescription>
              Selecciona una parametrizacion guardada (inventarioconfigtarjetas), la rama tenant SuperAdmin y los usuarios
              autorizados. Guardar con{' '}
              <code className="rounded bg-muted px-1 text-xs">PUT /api/inventario/config/formularios-autorizacion</code>{' '}
              (rol DIOS) incluyendo <code className="rounded bg-muted px-1 text-xs">tenantSuperAdminId</code> cuando aplica.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{panelAutorizacionFormulario}</div>

          <DialogFooter className="shrink-0 flex flex-col gap-3 border-t border-border bg-background px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {rutaIdsMarcados.length
                ? `${rutaIdsMarcados.length} formulario(s) listo(s) para autorizar`
                : tarjetaSeleccionadaAutorizacion
                  ? `Tarjeta «${tarjetaSeleccionadaAutorizacion.titulo}» sin ruta en catalogo`
                  : 'Selecciona una tarjeta guardada o formularios en Parametrizacion menu.'}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setOpenAutorizacion(false);
                  setOpenParametrizacion(true);
                }}
                disabled={saving}
              >
                Ir a parametrizacion
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-border bg-background text-foreground"
                onClick={() => setOpenAutorizacion(false)}
                disabled={saving}
              >
                Cerrar
              </Button>
              <Button
                type="button"
                variant="default"
                onClick={() => void guardar()}
                disabled={loading || saving || !esDios}
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar autorizaciones'
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

}
