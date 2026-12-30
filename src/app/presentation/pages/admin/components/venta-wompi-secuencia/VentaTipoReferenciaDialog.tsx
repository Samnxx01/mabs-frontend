import Precarga from '@/app/presentation/components/common/Precarga';
import { Plus, Settings2 } from 'lucide-react';
import { type TipoSecuenciaEmision } from '@/app/services/billingSecuencialService';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { etiquetaClasificacionConId } from '@/app/utils/tiposSecuenciaClasificacion';
import { etiquetaTipo, VALOR_NUEVO_TIPO_MODAL, blankNuevoTipoDraft, blankClasificacionDraft } from '../hooks/ventaWompiSecuenciaModalTipos';
import type { VentaWompiSecuenciaModalEstado } from '@/app/presentation/pages/admin/components/hooks/useVentaWompiSecuenciaModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPO_REFERENCIA } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = Pick<VentaWompiSecuenciaModalEstado, 'opcionesClasificacion' | 'tiposModalOpciones' | 'esNuevoTipoModal' | 'handleSeleccionTipoModal' | 'esEdicionMismoCodigo' | 'previewModalTipo' | 'registrarClasificacionPersonalizada' | 'guardarTipoDesdeModal' | 'nuevoTipoOpen' | 'setNuevoTipoOpen' | 'creandoTipo' | 'nuevoTipoDraft' | 'setNuevoTipoDraft' | 'tipoModalSeleccionado' | 'setTipoModalSeleccionado' | 'cargandoClasificaciones' | 'guardandoClasificacion' | 'agregarClasificacionOpen' | 'setAgregarClasificacionOpen' | 'nuevaClasificacionDraft' | 'setNuevaClasificacionDraft'>;

/** Sección de secuencias de referencia de venta (Wompi) (VentaTipoReferenciaDialog); solo pinta con el estado que le entrega `useVentaWompiSecuenciaModal`. */
export function VentaTipoReferenciaDialog({ opcionesClasificacion, tiposModalOpciones, esNuevoTipoModal, handleSeleccionTipoModal, esEdicionMismoCodigo, previewModalTipo, registrarClasificacionPersonalizada, guardarTipoDesdeModal, nuevoTipoOpen, setNuevoTipoOpen, creandoTipo, nuevoTipoDraft, setNuevoTipoDraft, tipoModalSeleccionado, setTipoModalSeleccionado, cargandoClasificaciones, guardandoClasificacion, agregarClasificacionOpen, setAgregarClasificacionOpen, nuevaClasificacionDraft, setNuevaClasificacionDraft }: Props) {
  return (
      <Dialog
        open={nuevoTipoOpen}
        onOpenChange={(next) => {
          setNuevoTipoOpen(next);
          if (!next) {
            setNuevoTipoDraft(blankNuevoTipoDraft());
            setTipoModalSeleccionado(VALOR_NUEVO_TIPO_MODAL);
            setNuevaClasificacionDraft(blankClasificacionDraft());
          }
        }}
      >
        <DialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-[520px] flex-col overflow-hidden border-destructive/20 bg-card p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-5">
          <DialogHeader className="shrink-0 pr-7 text-left">
            <DialogTitle className="break-words text-foreground">
              {nuevoTipoDraft.codigoOriginal ? 'Editar o duplicar tipo' : 'Nuevo tipo de referencia'}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {nuevoTipoDraft.codigoOriginal
                ? 'Se cargó el tipo seleccionado. Guarda para editar o cambia el código para insertar uno nuevo.'
                : 'Define un tipo de secuencia de venta. El padre se guarda en facturacionSoporteDocumento.'}
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-tipo-referencia" tema="tipo de referencia" bloques={AYUDA_TIPO_REFERENCIA} />
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-0.5 sm:pr-1">
            <div className="space-y-2">
              <Label htmlFor="nuevo-tipo-selector">Nombre en selector *</Label>
              <Select
                value={tipoModalSeleccionado}
                onValueChange={handleSeleccionTipoModal}
                disabled={creandoTipo}
              >
                <SelectTrigger id="nuevo-tipo-selector" className="w-full min-w-0">
                  <SelectValue placeholder="Selecciona un tipo o crea uno nuevo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={VALOR_NUEVO_TIPO_MODAL}>
                    <span className="flex items-center gap-1.5">
                      <Plus className="h-3.5 w-3.5" />
                      Crear nuevo tipo
                    </span>
                  </SelectItem>
                  {tiposModalOpciones.map((row) => (
                    <SelectItem key={row.codigo} value={row.codigo}>
                      {`${etiquetaTipo(row)} (${row.codigo})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id="nuevo-tipo-nombre"
                value={nuevoTipoDraft.nombre}
                onChange={(e) => setNuevoTipoDraft((p) => ({ ...p, nombre: e.target.value }))}
                placeholder={esNuevoTipoModal ? 'Nombre visible en el selector (ej. Carrito)' : 'Nombre visible en el selector'}
                disabled={creandoTipo}
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">
                {esNuevoTipoModal
                  ? 'Escribe el nombre del nuevo tipo. Los demás campos definen código, prefijo y clasificación.'
                  : 'Al elegir un tipo existente se cargan sus datos. Puedes editar el nombre y guardar.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nuevo-tipo-codigo">Código *</Label>
              <Input
                id="nuevo-tipo-codigo"
                value={nuevoTipoDraft.codigo}
                onChange={(e) => setNuevoTipoDraft((p) => ({ ...p, codigo: e.target.value.toUpperCase() }))}
                placeholder="SECUENCIA_CARRITO_V1"
                className="font-mono"
                disabled={creandoTipo}
                autoComplete="off"
              />
              {nuevoTipoDraft.codigoOriginal ? (
                <p className="text-xs text-muted-foreground">
                  Código actual: <span className="font-mono">{nuevoTipoDraft.codigoOriginal}</span>.
                  {' '}
                  {esEdicionMismoCodigo
                    ? 'Se actualizará este tipo.'
                    : 'Al cambiar el código se insertará un tipo nuevo.'}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="nuevo-tipo-descripcion">Descripción</Label>
              <Input
                id="nuevo-tipo-descripcion"
                value={nuevoTipoDraft.descripcion}
                onChange={(e) => setNuevoTipoDraft((p) => ({ ...p, descripcion: e.target.value }))}
                placeholder="Carrito de compra"
                disabled={creandoTipo}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
                <Label htmlFor="nuevo-tipo-secuencia">Clasificación de emisión *</Label>
                <Button
                  type="button"
                  size="sm"
                  className="h-auto min-h-8 w-full whitespace-normal border-destructive/30 px-2 text-destructive hover:bg-destructive/10 min-[420px]:w-auto"
                  onClick={() => {
                    setAgregarClasificacionOpen((prev) => {
                      const next = !prev;
                      if (next) {
                        setNuevaClasificacionDraft(blankClasificacionDraft());
                      }
                      return next;
                    });
                  }}
                  disabled={creandoTipo || guardandoClasificacion}
                >
                  <Settings2 className="mr-1 h-4 w-4" />
                  Parametrizar
                </Button>
              </div>
              <Select
                value={nuevoTipoDraft.clasificacionEmisionId || undefined}
                onValueChange={(value) => {
                  const seleccionada = opcionesClasificacion.find(
                    (op) => String(op.id) === value,
                  );
                  setNuevoTipoDraft((p) => ({
                    ...p,
                    clasificacionEmisionId: value,
                    tipoSecuencia: (seleccionada?.nombre || p.tipoSecuencia) as TipoSecuenciaEmision,
                  }));
                }}
                disabled={creandoTipo || cargandoClasificaciones || guardandoClasificacion || opcionesClasificacion.length === 0}
              >
                <SelectTrigger id="nuevo-tipo-secuencia" className="w-full min-w-0">
                  <SelectValue placeholder={
                    cargandoClasificaciones
                      ? <Precarga variante="linea" mensaje="Cargando" />
                      : (opcionesClasificacion.length ? 'Selecciona clasificación' : 'Sin clasificaciones')
                  }
                  />
                </SelectTrigger>
                <SelectContent>
                  {opcionesClasificacion.map((op) => (
                    <SelectItem
                      key={`${op.id}-${op.nombre}`}
                      value={String(op.id)}
                    >
                      {etiquetaClasificacionConId(op)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!cargandoClasificaciones && opcionesClasificacion.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No hay clasificaciones. Usa Parametrizar para crear la primera (id, nombre y etiqueta).
                </p>
              ) : null}
              {agregarClasificacionOpen ? (
                <div className="space-y-3 rounded-md border border-dashed border-destructive/20 bg-destructive/40 p-3">
                  <p className="text-xs text-muted-foreground">
                    Completa nombre y etiqueta y pulsa Guardar. El id (#1, #2…) se asigna solo al guardar; no se crea ningún registro hasta entonces.
                  </p>
                  <div className="grid gap-2 min-[480px]:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="parametrizar-clasificacion-nombre" className="text-xs">Nombre técnico</Label>
                      <Input
                        id="parametrizar-clasificacion-nombre"
                        value={nuevaClasificacionDraft.nombre}
                        onChange={(e) => setNuevaClasificacionDraft((p) => ({
                          ...p,
                          nombre: e.target.value.toUpperCase(),
                        }))}
                        placeholder="CARRITO_CONTADOR"
                        className="font-mono bg-card"
                        disabled={creandoTipo || guardandoClasificacion}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="parametrizar-clasificacion-etiqueta" className="text-xs">Etiqueta visible</Label>
                      <Input
                        id="parametrizar-clasificacion-etiqueta"
                        value={nuevaClasificacionDraft.etiqueta}
                        onChange={(e) => setNuevaClasificacionDraft((p) => ({
                          ...p,
                          etiqueta: e.target.value,
                        }))}
                        placeholder="CARRITO"
                        className="bg-card"
                        disabled={creandoTipo || guardandoClasificacion}
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => void registrarClasificacionPersonalizada()}
                    disabled={creandoTipo || guardandoClasificacion}
                  >
                    {guardandoClasificacion ? 'Guardando...' : 'Guardar clasificación'}
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="nuevo-tipo-prefijo">Prefijo *</Label>
              <Input
                id="nuevo-tipo-prefijo"
                value={nuevoTipoDraft.prefijo}
                onChange={(e) => setNuevoTipoDraft((p) => ({ ...p, prefijo: e.target.value }))}
                placeholder="SECUEN"
                className="font-mono"
                disabled={creandoTipo}
                autoComplete="off"
              />
            </div>
            <div className="min-w-0 rounded-md border border-destructive/10 bg-destructive/60 px-3 py-2">
              <p className="text-xs text-muted-foreground">Vista previa</p>
              <p className="break-all font-mono text-sm font-semibold text-destructive">{previewModalTipo}</p>
            </div>
          </div>
          <DialogFooter className="grid shrink-0 grid-cols-1 gap-2 border-t border-border pt-3 min-[420px]:grid-cols-2 sm:flex sm:justify-end">
            <Button
              type="button"
              onClick={() => setNuevoTipoOpen(false)}
              className="w-full sm:w-auto"
              disabled={creandoTipo}
            >
              Cancelar
            </Button>
            <Button type="button" className="h-auto min-h-10 w-full whitespace-normal sm:w-auto" onClick={() => void guardarTipoDesdeModal()} disabled={creandoTipo}>
              {creandoTipo
                ? 'Guardando...'
                : (esEdicionMismoCodigo ? 'Guardar cambios' : 'Insertar tipo')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
