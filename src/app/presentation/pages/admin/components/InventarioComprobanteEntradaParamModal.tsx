import React from 'react';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TIPO_DOCUMENTO_ENTRADA_FISICA } from '../inventario/inventarioComprasMensajes';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import InventarioDocumentoSoporteConfigModal from './InventarioDocumentoSoporteConfigModal';
import { labelDocumentoSoporte } from '@/app/services/inventario/documentoSoporteNumeracion';
import { useInventarioComprobanteEntradaParamModal } from './hooks/useInventarioComprobanteEntradaParamModal';
import { InventarioComprobanteEntradaParamModalProps, USO_TIPO_CATALOGO } from './hooks/inventarioComprobanteEntradaParamModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_PARAM_COMPROBANTE_ENTRADA } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export { buildRecepcionItems, ordenCompraTienePendienteRecepcion } from './hooks/inventarioComprobanteEntradaParamModalTipos';
export type { InventarioComprobanteEntradaParamValues, InventarioComprobanteEntradaParamModalProps } from './hooks/inventarioComprobanteEntradaParamModalTipos';

export default function InventarioComprobanteEntradaParamModal(props: InventarioComprobanteEntradaParamModalProps): React.ReactElement {
  const { open, onOpenChange, saving = false, recepcionAutomatica = false } = props;
  const {
    ordenesSorted,
    ordenesElegibles,
    orden,
    ordenTienePendienteRecepcion,
    tieneSecuenciaEntrada,
    tipoEntradaConfig,
    numeroSugerido,
    consecutivoSeleccionado,
    canPreview,
    values,
    setValues,
    tiposDoc,
    configOpen,
    setConfigOpen,
    submitting,
    elegirTipoDocumento,
    generarNumero,
    elegirOrden,
    generarComprobante,
    alGuardarSecuencias,
    cambiarApertura,
  } = useInventarioComprobanteEntradaParamModal(props);

  return (
    <Dialog
      open={open}
      onOpenChange={cambiarApertura}
    >
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-xl overflow-y-auto border-border bg-background text-foreground">
        <DialogHeader className="pr-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Parametrizar comprobante de entrada
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                {recepcionAutomatica
                  ? 'Define el documento soporte y la orden. Las OC sin pendiente (ya recibidas) no aparecen en la lista.'
                  : 'Recepción manual: OC con pendiente. El comprobante queda en borrador; al confirmar no mueve kardex. Use Movimientos para el subproceso de entrada.'}
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full shrink-0 sm:w-auto"
              onClick={() => setConfigOpen(true)}
              disabled={saving}
            >
              Parametrizar
            </Button>
          </div>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariocomprobanteentradaparammodal-1" tema="comprobante de entrada" bloques={AYUDA_PARAM_COMPROBANTE_ENTRADA} />

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Tipo documento soporte</Label>
              <Select
                value={values.documentoTipo}
                onValueChange={elegirTipoDocumento}
                disabled={!tiposDoc.length || !tieneSecuenciaEntrada}
              >
                <SelectTrigger className="border-input bg-background [&>span]:line-clamp-none">
                  <SelectValue placeholder={tiposDoc.length ? 'Selecciona tipo' : 'Configura tipos en Parametrizar'} />
                </SelectTrigger>
                <SelectContent className="max-h-72 min-w-[var(--radix-select-trigger-width)] border-border bg-popover">
                  {tiposDoc.map((t) => {
                    const esEntradaFisica = t.codigo === TIPO_DOCUMENTO_ENTRADA_FISICA;
                    const uso = USO_TIPO_CATALOGO[t.codigo] || 'Otro paso del flujo';
                    return (
                      <SelectItem
                        key={t.id || t.codigo}
                        value={t.codigo}
                        disabled={!esEntradaFisica}
                        className={esEntradaFisica ? undefined : 'opacity-60'}
                      >
                        {t.codigo === TIPO_DOCUMENTO_ENTRADA_FISICA && numeroSugerido
                          ? `${t.codigo} · ${numeroSugerido}`
                          : labelDocumentoSoporte(t)} · {uso}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {tipoEntradaConfig ? (
                <p className="text-xs text-muted-foreground">
                  Prefijo {tipoEntradaConfig.prefijo} · {tipoEntradaConfig.padding} digitos ·{' '}
                  {consecutivoSeleccionado
                    ? `consecutivo OC #${consecutivoSeleccionado}`
                    : `siguiente global #${tipoEntradaConfig.siguiente}`}
                </p>
              ) : null}
              {!tieneSecuenciaEntrada ? (
                <p className="text-xs text-destructive">
                  Falta {TIPO_DOCUMENTO_ENTRADA_FISICA} en el catalogo. Use «Parametrizar» para crearla o activarla.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Solo {TIPO_DOCUMENTO_ENTRADA_FISICA} es seleccionable aqui. Los demas tipos del catalogo aparecen como referencia.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Número documento soporte</Label>
              <div className="flex gap-2">
                <Input
                  value={values.documentoNumero}
                  onChange={(e) => setValues((p) => ({ ...p, documentoNumero: e.target.value }))}
                  className="border-input bg-background"
                  placeholder="Ej. REC-000123"
                  autoComplete="off"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving || !tieneSecuenciaEntrada}
                  onClick={generarNumero}
                  title="Sugerir consecutivo"
                >
                  Generar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Secuencia del comprobante fisico de entrada ({TIPO_DOCUMENTO_ENTRADA_FISICA}). Al confirmar se genera aparte el comprobante contable (COMPROBANTE_ENTRADA).
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Orden de compra</Label>
            <Select
              value={values.ordenId}
              onValueChange={elegirOrden}
            >
              <SelectTrigger className="border-input bg-background">
                <SelectValue
                  placeholder={
                    ordenesElegibles.length
                      ? 'Selecciona OC con pendiente'
                      : ordenesSorted.length
                        ? 'No hay OC CONFIRMADAS con cantidades pendientes'
                        : 'No hay órdenes de compra'
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-72 border-border bg-popover">
                {ordenesElegibles.map((oc) => (
                  <SelectItem key={getOrdenCompraId(oc)} value={getOrdenCompraId(oc)}>
                    {oc.numeroOrden} · {oc.proveedor?.nombre || 'Proveedor'} · {oc.estado}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {orden ? (
              <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                <p className="text-foreground">
                  <span className="text-muted-foreground">Proveedor: </span>
                  {orden.proveedor?.nombre} (NIT {orden.proveedor?.nit})
                </p>
                <p className="text-muted-foreground">OC: {orden.numeroOrden}</p>
                {!ordenTienePendienteRecepcion ? (
                  <p className="mt-1 text-xs text-muted-foreground">Esta OC no tiene cantidades pendientes por recibir; no es posible generar comprobante.</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!canPreview}
            onClick={() => void generarComprobante()}
          >
            {submitting ? 'Generando...' : 'Generar comprobante'}
          </Button>
        </DialogFooter>
      </DialogContent>

      <InventarioDocumentoSoporteConfigModal
        open={configOpen}
        onOpenChange={setConfigOpen}
        onSaved={alGuardarSecuencias}
      />
    </Dialog>
  );

}
