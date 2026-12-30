import Precarga from '@/app/presentation/components/common/Precarga';
import { useState } from 'react';
import { ClipboardList, Download, Hash, Layers, Plus, Radio, RefreshCw, RotateCcw, Save } from 'lucide-react';
import { GovernedButton, PRODUCT_ACTION_IDS } from '@/app/presentation/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { etiquetaTipo, etiquetaCatalogo } from '../hooks/ventaWompiSecuenciaModalTipos';
import { useAccionesSecuencias } from './hooks/useAccionesSecuencias';
import { useEstadoReseteoSecuencia } from '@/app/hooks/billing/useEstadoReseteoSecuencia';
import { EstadoReseteoSecuenciaPanel } from '@/app/presentation/components/billing/EstadoReseteoSecuenciaPanel';
import { AuditoriaReseteosDialog } from '@/app/presentation/components/billing/AuditoriaReseteosDialog';
import type { VentaWompiSecuenciaModalEstado } from '@/app/presentation/pages/admin/components/hooks/useVentaWompiSecuenciaModal';
import type { Props as PropsDelComponente } from '@/app/presentation/pages/admin/components/hooks/ventaWompiSecuenciaModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_SECUENCIAS_VENTA } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = Pick<VentaWompiSecuenciaModalEstado, 'realtimeConnected' | 'metaTipo' | 'sinTiposConfigurados' | 'codigoSeleccionadoFormulario' | 'sinTipoSeleccionado' | 'tipoLimite' | 'conLimite' | 'esProductosContador' | 'tipoSeleccionado' | 'etiquetaSeleccionada' | 'codigoActivo' | 'prefijoTipo' | 'filasResumen' | 'exportarParametrizacion' | 'loadConfig' | 'handleCambioTipoReferencia' | 'abrirModalTipo' | 'capacidadPorDigitos' | 'maxRegistrosEfectivo' | 'contadorUltimo' | 'siguienteEfectivo' | 'emisionesHistoricas' | 'preview' | 'ejecutarRecalcularTodos' | 'limiteAlcanzado' | 'disponibles' | 'save' | 'codigoSecuencia' | 'loading' | 'setLoading' | 'saving' | 'reseteando' | 'setResetConfirmOpen' | 'setResetTodosConfirmOpen' | 'procesandoTodos' | 'creandoTipo' | 'catalogoDocumentos' | 'tiposEnriquecidos' | 'config' | 'setConfig'> & Pick<PropsDelComponente, 'open' | 'onOpenChange' | 'codigoRestringido'>;

/** Sección de secuencias de referencia de venta (Wompi) (VentaSecuenciasDialog); solo pinta con el estado que le entrega `useVentaWompiSecuenciaModal`. */
export function VentaSecuenciasDialog(props: Props) {
  const { realtimeConnected, metaTipo, sinTiposConfigurados, codigoSeleccionadoFormulario, sinTipoSeleccionado, tipoLimite, conLimite, esProductosContador, tipoSeleccionado, etiquetaSeleccionada, codigoActivo, prefijoTipo, filasResumen, exportarParametrizacion, handleCambioTipoReferencia, abrirModalTipo, capacidadPorDigitos, maxRegistrosEfectivo, contadorUltimo, siguienteEfectivo, emisionesHistoricas, preview, ejecutarRecalcularTodos, limiteAlcanzado, disponibles, save, codigoSecuencia, loading, saving, reseteando, setResetTodosConfirmOpen, procesandoTodos, creandoTipo, catalogoDocumentos, tiposEnriquecidos, config, open, onOpenChange, codigoRestringido } = props;
  const { avisarTiempoReal, recalcular, pedirReset, cambiarNombre, cambiarDescripcion, cambiarDigitos, cambiarTipoLimite, cambiarMaximo, alternarSincronizacion } = useAccionesSecuencias(props);
  // Estado del reseteo (sandbox/producción DIAN, ciclo e historial); se recarga cuando cambian contador o emisiones.
  const reseteo = useEstadoReseteoSecuencia(codigoSeleccionadoFormulario, open && !esProductosContador, `${contadorUltimo}|${emisionesHistoricas}`);
  const reseteoBloqueado = reseteo.estado ? !reseteo.estado.reseteoPermitido : false;
  // Diálogo de auditoría de reseteos (estado de presentación: abierto/cerrado).
  const [auditoriaAbierta, setAuditoriaAbierta] = useState(false);
  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none flex-col overflow-hidden border-slate-200 bg-card p-3 text-foreground shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-5 lg:w-[min(1050px,calc(100vw-3rem))]">
          <DialogHeader className="shrink-0 border-b border-border pb-3 pr-7 text-left sm:pb-4">
            <DialogTitle className="flex min-w-0 flex-wrap items-center gap-2 break-words text-foreground">
              <Hash className="h-5 w-5 shrink-0 text-foreground" />
              {codigoRestringido ? 'Secuencia Wompi del generador de enlaces' : 'Secuencias de venta'}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => setAuditoriaAbierta(true)}
                title="Ver la auditoría de reseteos de las secuencias"
              >
                <ClipboardList className="mr-1.5 h-3.5 w-3.5" />
                Auditoría
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={realtimeConnected
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-amber-500/60 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300'}
                onClick={avisarTiempoReal}
                title={realtimeConnected ? 'Secuencias sincronizadas en tiempo real' : 'Reconectar visualización en tiempo real'}
              >
                <Radio className={`mr-1.5 h-3.5 w-3.5 ${realtimeConnected ? 'animate-pulse' : ''}`} />
                Visualización en tiempo real
              </Button>
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {codigoRestringido ? 'Administra la secuencia utilizada por este modulo.' : 'Administra las secuencias de venta.'} El consecutivo avanza al emitir;
              recalcular sincroniza con las emisiones y resetear archiva el histórico del tipo, lo audita y
              empieza un ciclo nuevo (contador 0, próximo 1). La factura electrónica solo se resetea al cumplir su ciclo.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-secuencias-venta" tema="secuencias de venta" bloques={AYUDA_SECUENCIAS_VENTA} />

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-0.5 sm:pr-1">
            {filasResumen.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-muted/50">
                <div className="flex flex-col gap-3 border-b border-border bg-card px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                    <Layers className="h-4 w-4 text-muted-foreground" />
                    {filasResumen.length}
                    {' '}
                    secuencias en billingSecuencial
                  </div>
                  <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 sm:flex sm:flex-wrap sm:justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-auto min-h-8 w-full whitespace-normal border-border text-foreground sm:w-auto"
                      disabled={loading || tiposEnriquecidos.length === 0}
                      onClick={exportarParametrizacion}
                    >
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Exportar parametrización
                    </Button>
                    {!codigoRestringido && (<Button
                      type="button"
                      size="sm"
                      className="h-auto min-h-8 w-full whitespace-normal border-border text-foreground sm:w-auto"
                      disabled={loading || saving || reseteando || procesandoTodos}
                      onClick={() => void ejecutarRecalcularTodos()}
                    >
                      <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${procesandoTodos ? 'animate-spin' : ''}`} />
                      Recalcular todos
                    </Button>)}
                    {!codigoRestringido && (<Button
                      type="button"
                      size="sm"
                      className="h-auto min-h-8 w-full whitespace-normal border-destructive/40 text-destructive hover:bg-destructive/5 sm:w-auto"
                      disabled={loading || saving || reseteando || procesandoTodos}
                      onClick={() => setResetTodosConfirmOpen(true)}
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                      Resetear todos
                    </Button>)}
                  </div>
                </div>
                <div className="max-h-52 overflow-auto overscroll-contain">
                  <table className="min-w-[720px] w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-medium">Tipo</th>
                        <th className="px-3 py-2 font-medium">Código</th>
                        <th className="px-3 py-2 font-medium text-right">Contador</th>
                        <th className="px-3 py-2 font-medium text-right">Próximo</th>
                        <th className="px-3 py-2 font-medium text-right">Emisiones BD</th>
                        <th className="px-3 py-2 font-medium">Vista previa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filasResumen.map((fila) => {
                        const activa = fila.codigo === codigoSeleccionadoFormulario;
                        return (
                          <tr
                            key={fila.codigo}
                            className={`cursor-pointer border-t border-slate-200/80 transition-colors ${
                              activa ? 'bg-info/80' : 'bg-card hover:bg-muted'
                            }`}
                            onClick={() => handleCambioTipoReferencia(fila.codigo)}
                          >
                            <td className="px-3 py-2 font-medium text-foreground">{fila.nombre}</td>
                            <td className="px-3 py-2 font-mono text-muted-foreground">{fila.codigo}</td>
                            <td className="px-3 py-2 text-right font-mono">{fila.contador}</td>
                            <td className="px-3 py-2 text-right font-mono">{fila.proximo}</td>
                            <td className="px-3 py-2 text-right font-mono">{fila.emisionesBd}</td>
                            <td className="px-3 py-2 font-mono text-foreground">{fila.preview}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {codigoSeleccionadoFormulario ? (
              <div className="rounded-md border border-info/20 bg-info/60 px-3 py-2 text-xs text-info">
                <p className="font-semibold">
                  Editando:
                  {' '}
                  {etiquetaSeleccionada}
                  {' '}
                  (
                  <span className="font-mono">{codigoSeleccionadoFormulario}</span>
                  )
                </p>
                <p className="mt-1 text-info/80">
                  Guardar, reset y recalcular aplican solo a esta fila.
                  {!codigoRestringido && 'Usa los botones del resumen para operar sobre todas las secuencias.'}
                </p>
              </div>
            ) : null}
            {sinTiposConfigurados ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
                <p>No hay registros en facturacionSoporteDocumento para secuencias de venta.</p>
                {!codigoRestringido && (<Button
                  type="button"
                  size="sm"
                  className="mt-3 border-slate-300 text-foreground hover:bg-muted"
                  onClick={abrirModalTipo}
                  disabled={loading || saving || creandoTipo}
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Nuevo tipo de referencia
                </Button>)}
              </div>
            ) : null}

            {sinTipoSeleccionado && !sinTiposConfigurados ? (
              <div className="rounded-md border border-warning/50 bg-warning/10 px-4 py-3 text-sm text-warning">
                Selecciona un <span className="font-semibold">tipo de referencia</span> en el formulario para guardar la parametrización.
              </div>
            ) : null}

            <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              {codigoActivo ? (
                <>
                  Tipo: <span className="font-semibold text-foreground">{etiquetaTipo(tipoSeleccionado || config)}</span>
                  {' · '}
                  Código: <span className="font-mono text-foreground">{codigoActivo}</span>
                  {prefijoTipo ? (
                    <>
                      {' · '}
                      Prefijo: <span className="font-mono text-foreground">{prefijoTipo}</span>
                    </>
                  ) : null}
                  {' · '}
                </>
              ) : null}
              Contador: <span className="font-mono text-foreground">{sinTipoSeleccionado ? 0 : contadorUltimo}</span>
              {' · '}
              Próximo: <span className="font-mono text-foreground">{sinTipoSeleccionado ? '—' : siguienteEfectivo}</span>
              {' · '}
              En BD: <span className="font-mono text-foreground">{emisionesHistoricas}</span>
              {' · '}
              Límite:{' '}
              <span className="font-mono text-foreground">
                {conLimite && maxRegistrosEfectivo != null
                  ? maxRegistrosEfectivo.toLocaleString('es-CO')
                  : 'Sin límite'}
              </span>
              {disponibles != null ? (
                <>
                  {' · '}
                  Disponibles: <span className="font-mono text-foreground">{disponibles.toLocaleString('es-CO')}</span>
                </>
              ) : (
                <>
                  {' · '}
                  Tope técnico: <span className="font-mono text-foreground">{capacidadPorDigitos.toLocaleString('es-CO')}</span>
                </>
              )}
            </div>

            {codigoActivo && !esProductosContador ? (
              <EstadoReseteoSecuenciaPanel
                estado={reseteo.estado} cargando={reseteo.cargando} error={reseteo.error}
                onCambiarAmbiente={(v) => void reseteo.cambiarAmbiente(v)} guardandoAmbiente={reseteo.guardandoAmbiente} errorAmbiente={reseteo.errorAmbiente}
              />
            ) : null}

            <div id="parametrizacion-secuencia-form" className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <div className="flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
                  <Label htmlFor="tipo-referencia-venta">Tipo de referencia *</Label>
                  {!codigoRestringido && (<Button
                    type="button"
                    size="sm"
                    className="h-8 w-full border-border text-foreground hover:bg-muted min-[480px]:w-auto"
                    onClick={abrirModalTipo}
                    disabled={loading || saving || creandoTipo}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Nuevo tipo
                  </Button>)}
                </div>
                <Select
                  value={codigoSecuencia || undefined}
                  onValueChange={(value) => handleCambioTipoReferencia(value)}
                  disabled={loading || saving || creandoTipo || sinTiposConfigurados}
                >
                  <SelectTrigger id="tipo-referencia-venta">
                    <SelectValue placeholder={
                      loading
                        ? <Precarga variante="linea" mensaje="Cargando" />
                        : (sinTiposConfigurados ? 'Sin tipos en facturacionSoporteDocumento' : 'Selecciona tipo de referencia')
                    }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {catalogoDocumentos.map((tipo) => (
                      <SelectItem
                        key={tipo.facturacionSoporteDocumentoId || tipo.codigo}
                        value={tipo.codigo}
                      >
                        {etiquetaCatalogo(tipo)}
                        {' '}
                        <span className="font-mono text-muted-foreground">({tipo.codigo})</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="wompi-seq-nombre">Nombre del tipo</Label>
                <Input
                  id="wompi-seq-nombre"
                  value={String(config.nombre || '')}
                  onChange={(e) => cambiarNombre(e.target.value)}
                  placeholder="Factura POS"
                  disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                  autoComplete="off"
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="wompi-seq-descripcion">Descripción</Label>
                <Input
                  id="wompi-seq-descripcion"
                  value={String(config.descripcion || '')}
                  onChange={(e) => cambiarDescripcion(e.target.value)}
                  placeholder={metaTipo.descripcion}
                  disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                  autoComplete="off"
                />
              </div>

              {prefijoTipo ? (
                <div className="space-y-2 md:col-span-2">
                  <Label>Prefijo del tipo</Label>
                  <div className="rounded-md border border-border bg-muted/20 px-3 py-2 font-mono text-sm">
                    {prefijoTipo}
                    <p className="mt-1 text-xs font-sans text-muted-foreground">
                      Se define al crear o editar el tipo con Nuevo tipo.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="wompi-seq-padding">Dígitos de secuencia</Label>
                <Input
                  id="wompi-seq-padding"
                  type="number"
                  min={1}
                  max={12}
                  value={String(config.padding ?? 6)}
                  onChange={(e) => cambiarDigitos(e.target.value)}
                  disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                />
                <p className="text-xs text-muted-foreground">
                  Límite por dígitos: {capacidadPorDigitos.toLocaleString('es-CO')}.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wompi-seq-limite">Límite de registros</Label>
                <Select
                  value={tipoLimite}
                  onValueChange={cambiarTipoLimite}
                  disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                >
                  <SelectTrigger id="wompi-seq-limite">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CON_LIMITE">Con límite de registros</SelectItem>
                    <SelectItem value="SIN_LIMITE">Sin límite de registros</SelectItem>
                  </SelectContent>
                </Select>
                {!conLimite ? (
                  <p className="text-xs text-muted-foreground">
                    Sin tope de cantidad: el sistema solo valida el límite técnico por dígitos
                    {' '}
                    ({capacidadPorDigitos.toLocaleString('es-CO')} con {config.padding} dígitos).
                  </p>
                ) : null}
              </div>

              {conLimite ? (
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="wompi-seq-max">Máximo de registros</Label>
                  <Input
                    id="wompi-seq-max"
                    type="number"
                    min={1}
                    max={capacidadPorDigitos}
                    value={String(config.maxRegistrosSecuencia ?? maxRegistrosEfectivo ?? 1000)}
                    onChange={(e) => cambiarMaximo(e.target.value)}
                    disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                  />
                </div>
              ) : null}

              {esProductosContador ? (
                <div className="space-y-2 md:col-span-2">
                  <Label>Sincronización automática</Label>
                  <GovernedButton
                    actionId={PRODUCT_ACTION_IDS.MANAGE_SALES_SEQUENCE}
                    type="button"
                    variant={config.sincronizacionAutomatica !== false ? 'secondary' : 'outline'}
                    className="w-full justify-center"
                    onClick={alternarSincronizacion}
                    disabled={loading || saving || sinTiposConfigurados || sinTipoSeleccionado}
                  >
                    {config.sincronizacionAutomatica !== false ? 'Activa' : 'Inactiva'}
                  </GovernedButton>
                  <p className="text-xs text-muted-foreground">
                    Activa: en cada alta el contador se autocorrige contra el total real de la colección
                    productos (nunca lo baja si luego se eliminan productos). Inactiva: el alta usa el
                    consecutivo guardado en billingSecuencial tal cual, sin recalcular.
                  </p>
                </div>
              ) : null}

            </div>

            <div className="rounded-md border border-border bg-background px-3 py-3">
              <p className="text-xs text-muted-foreground">
                {metaTipo.previewLabel}
                {' '}
                (próximo {siguienteEfectivo} · contador {contadorUltimo}
                {emisionesHistoricas !== contadorUltimo
                  ? ` · ${emisionesHistoricas} emisión(es) en histórico`
                  : ''}
                )
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-foreground">{preview}</p>
            </div>

            {limiteAlcanzado ? (
              <div className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning dark:text-warning">
                Este tipo alcanzó el máximo de {maxRegistrosEfectivo} registros configurados. Aumenta el límite o cambia a sin límite para seguir emitiendo.
              </div>
            ) : null}
          </div>

          <DialogFooter className="grid shrink-0 grid-cols-1 gap-2 border-t border-border pt-3 lg:flex lg:flex-row lg:justify-between">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
              <Button
                type="button"
                onClick={() => void recalcular()}
                className="h-auto min-h-10 w-full whitespace-normal lg:w-auto"
                disabled={loading || saving || reseteando || procesandoTodos || sinTipoSeleccionado}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {codigoSeleccionadoFormulario
                  ? `Recalcular ${etiquetaSeleccionada}`
                  : 'Recalcular'}
              </Button>
              <Button
                type="button"
                className="h-auto min-h-10 w-full whitespace-normal border-destructive/50 text-destructive hover:bg-destructive/10 lg:w-auto"
                onClick={pedirReset}
                disabled={loading || saving || reseteando || procesandoTodos || sinTipoSeleccionado || reseteoBloqueado}
                title={reseteoBloqueado ? reseteo.estado?.motivoBloqueo ?? undefined : undefined}
              >
                <RotateCcw className={`mr-2 h-4 w-4 ${reseteando ? 'animate-spin' : ''}`} />
                {reseteando
                  ? 'Reseteando...'
                  : (codigoSeleccionadoFormulario
                    ? `Resetear ${etiquetaSeleccionada}`
                    : 'Resetear secuencia')}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 lg:flex">
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="w-full lg:w-auto"
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="button" className="w-full lg:w-auto" onClick={() => void save()} disabled={loading || saving || reseteando || sinTiposConfigurados || sinTipoSeleccionado}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Guardando...' : 'Guardar'}
              </Button>
            </div>
          </DialogFooter>
          {/* Anidado dentro del contenido para que Radix gestione foco y cierre por capas. */}
          <AuditoriaReseteosDialog
            open={auditoriaAbierta}
            onOpenChange={setAuditoriaAbierta}
            tipos={filasResumen.map((f) => ({ codigo: String(f.codigo), nombre: String(f.nombre) }))}
          />
        </DialogContent>
      </Dialog>
  );
}
