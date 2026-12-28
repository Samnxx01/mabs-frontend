/**
 * Emisión de factura electrónica por prestación de servicios. Los importes en pantalla son una vista previa sin impuestos:
 * mandan los del servidor. «Revisar y emitir» abre la vista previa calculada por el servidor (sin tomar consecutivo)
 * y solo desde ella se emite.
 */
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import { useMediosPago } from '@/app/hooks/facturacion/useBusquedasFactura';
import { useEmisionFacturaServicios } from '@/app/hooks/facturacion/useEmisionFacturaServicios';
import { BannerError, Campo, CampoInput, CampoSelect, EncabezadoPantalla, ListaMensajes } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import EntornoDianIndicador from '@/app/presentation/components/compras/EntornoDianIndicador';
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import FacturaEmitidaPanel from '@/app/presentation/components/facturacion/FacturaEmitidaPanel';
import LineasServicio from '@/app/presentation/components/facturacion/LineasServicio';
import SelectorAdquirente from '@/app/presentation/components/facturacion/SelectorAdquirente';
import VistaPreviaFacturaServicios from '@/app/presentation/components/facturacion/VistaPreviaFacturaServicios';
import type { FormaPago } from '@/app/types/facturacionServicios';

const FORMAS = [{ valor: 'CONTADO', etiqueta: 'Contado' }, { valor: 'CREDITO', etiqueta: 'Crédito' }];

function ContenidoFacturaServicios(): React.ReactElement {
  const e = useEmisionFacturaServicios();
  const medios = useMediosPago();
  const entorno = useEntornoDian();
  const b = e.borrador;
  const indicador = <EntornoDianIndicador entorno={entorno.entorno} error={entorno.error} cargando={entorno.cargando} avisos={entorno.avisos} />;
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.facturaServicios} titulo="Factura de servicios" descripcion="Emite una factura electrónica de venta por prestación de servicios." />
      {indicador}
      {e.factura ? <FacturaEmitidaPanel key={e.factura.id} factura={e.factura} aviso={e.aviso} onNueva={e.nueva} /> : (
        <fieldset disabled={e.emitiendo} className="space-y-4">
          <SelectorAdquirente adquirente={b.adquirente} onCambio={(adquirente) => e.cambiar({ adquirente })} />
          <LineasServicio lineas={b.lineas} onAgregar={e.agregarLinea} onCambiar={e.cambiarLinea} onQuitar={e.quitarLinea} />
          <div className="grid gap-3 md:grid-cols-3">
            <CampoSelect etiqueta="Forma de pago" valor={b.formaPago} opciones={FORMAS} onCambio={(v) => e.cambiar({ formaPago: v === 'CREDITO' ? 'CREDITO' : ('CONTADO' as FormaPago) })} />
            {b.formaPago === 'CREDITO' ? <CampoInput etiqueta="Vencimiento *" tipo="date" valor={b.fechaVencimiento} onCambio={(v) => e.cambiar({ fechaVencimiento: v })} /> : null}
            <CampoSelect etiqueta="Medio de pago *" valor={b.metodoPagoId} opciones={medios.datos} onCambio={(v) => e.cambiar({ metodoPagoId: v })} />
          </div>
          <BannerError mensaje={medios.error} />
          <Campo etiqueta="Observaciones">
            <Textarea rows={3} maxLength={500} value={b.observaciones} onChange={(ev) => e.cambiar({ observaciones: ev.target.value })} />
          </Campo>
          <p className="text-right text-sm">
            <strong>Subtotal (vista previa): $ {e.subtotal.toLocaleString('es-CO')}</strong>
            <span className="block text-xs text-muted-foreground">Sin impuestos. El servidor calcula los impuestos y el total definitivos.</span>
          </p>
          <ListaMensajes mensajes={e.errores} />
          <BannerError mensaje={e.error} />
          <div className="flex justify-end gap-2">
            {e.claveUsada ? <Button type="button" variant="secondary" onClick={e.nueva}>Nueva factura</Button> : null}
            <Button type="button" onClick={() => { void e.revisar(); }} disabled={e.emitiendo || e.previsualizando}>Revisar y emitir</Button>
          </div>
        </fieldset>
      )}
      <Dialog open={e.confirmando} onOpenChange={(abierto) => { if (!abierto) e.cancelar(); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>Vista previa de la factura</DialogTitle></DialogHeader>
          {indicador}
          {e.previsualizando ? <p className="py-8 text-center text-sm text-muted-foreground">Calculando la factura en el servidor…</p> : null}
          <BannerError mensaje={e.errorVista} />
          {e.vistaPrevia ? <VistaPreviaFacturaServicios vista={e.vistaPrevia} /> : null}
          {e.vistaPrevia ? (
            <p className="text-xs text-muted-foreground">Revise que todo esté correcto. La emisión consume un consecutivo de la resolución y no se puede deshacer desde esta pantalla.</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={e.cancelar} disabled={e.emitiendo}>Volver y corregir</Button>
            <Button type="button" onClick={() => { void e.emitir(); }} disabled={!e.vistaPrevia || e.emitiendo || e.previsualizando || entorno.cargando}>
              {e.emitiendo ? 'Emitiendo…' : 'Todo correcto, emitir'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function FacturaServicios(): React.ReactElement {
  return <VistaPantalla componente="FacturaServicios"><ContenidoFacturaServicios /></VistaPantalla>;
}
