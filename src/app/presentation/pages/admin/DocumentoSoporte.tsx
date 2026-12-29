/**
 * Documento soporte electrónico (compras a proveedores no obligados a facturar). Formulario aparte de la facturación de
 * venta: «Revisar y emitir» pide la vista previa al servidor sin tomar consecutivo y solo desde ella se emite. Solo opera
 * en producción. Debajo, la lista paginada de documentos emitidos.
 * EN: Electronic support document screen: server preview first, then issue; production only.
 */
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import { useMediosPago } from '@/app/hooks/facturacion/useBusquedasFactura';
import { useDocumentosSoporte } from '@/app/hooks/facturacion/useDocumentosSoporte';
import { useEmisionDocumentoSoporte } from '@/app/hooks/facturacion/useEmisionDocumentoSoporte';
import { BannerError, BannerInfo, Campo, CampoInput, CampoSelect, EncabezadoPantalla, ListaMensajes } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import EntornoDianIndicador from '@/app/presentation/components/compras/EntornoDianIndicador';
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import DocumentoSoporteEmitidoPanel from '@/app/presentation/components/documento-soporte/DocumentoSoporteEmitidoPanel';
import LineasDocumentoSoporte from '@/app/presentation/components/documento-soporte/LineasDocumentoSoporte';
import ListaDocumentosSoporte from '@/app/presentation/components/documento-soporte/ListaDocumentosSoporte';
import SelectorVendedorSoporte from '@/app/presentation/components/documento-soporte/SelectorVendedorSoporte';
import VistaPreviaDocumentoSoporte from '@/app/presentation/components/documento-soporte/VistaPreviaDocumentoSoporte';
import { PROCEDENCIAS_SOPORTE } from '@/app/utils/documentoSoporte';
import type { FormaPago } from '@/app/types/facturacionServicios';

const FORMAS = [{ valor: 'CONTADO', etiqueta: 'Contado' }, { valor: 'CREDITO', etiqueta: 'Crédito' }];

function ContenidoDocumentoSoporte(): React.ReactElement {
  const lista = useDocumentosSoporte();
  const e = useEmisionDocumentoSoporte(lista.recargar);
  const medios = useMediosPago();
  const entorno = useEntornoDian();
  const b = e.borrador;
  const indicador = <EntornoDianIndicador entorno={entorno.entorno} error={entorno.error} cargando={entorno.cargando} avisos={entorno.avisos} />;
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.documentoSoporte} titulo="Documento soporte" descripcion="Soporta compras a proveedores no obligados a facturar electrónicamente." />
      {indicador}
      <BannerInfo tipo="info" mensaje="El documento soporte solo se emite en producción y requiere una resolución DIAN de documento soporte con su código de secuencia." />
      {e.documento ? <DocumentoSoporteEmitidoPanel key={e.documento.id} documento={e.documento} aviso={e.aviso} onNuevo={e.nuevo} /> : (
        <fieldset disabled={e.emitiendo} className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <SelectorVendedorSoporte vendedor={b.vendedor} onCambio={(vendedor) => e.cambiar({ vendedor })} />
            <CampoSelect etiqueta="Procedencia *" valor={b.procedencia} vacio="" opciones={PROCEDENCIAS_SOPORTE} onCambio={(v) => e.cambiar({ procedencia: v === 'NO_RESIDENTE' ? 'NO_RESIDENTE' : 'RESIDENTE' })} />
          </div>
          <LineasDocumentoSoporte lineas={b.lineas} onAgregar={e.agregarLinea} onCambiar={e.cambiarLinea} onQuitar={e.quitarLinea} />
          <div className="grid gap-3 md:grid-cols-3">
            <CampoSelect etiqueta="Forma de pago" valor={b.formaPago} vacio="" opciones={FORMAS} onCambio={(v) => e.cambiar({ formaPago: v === 'CREDITO' ? 'CREDITO' : ('CONTADO' as FormaPago) })} />
            {b.formaPago === 'CREDITO' ? <CampoInput etiqueta="Vencimiento *" tipo="date" valor={b.fechaVencimiento} onCambio={(v) => e.cambiar({ fechaVencimiento: v })} /> : null}
            <CampoSelect etiqueta="Medio de pago *" valor={b.metodoPagoId} opciones={medios.datos} onCambio={(v) => e.cambiar({ metodoPagoId: v })} />
          </div>
          <BannerError mensaje={medios.error} />
          <Campo etiqueta="Observaciones">
            <Textarea rows={3} maxLength={500} value={b.observaciones} onChange={(ev) => e.cambiar({ observaciones: ev.target.value })} />
          </Campo>
          <p className="text-right text-sm">
            <strong>Subtotal (vista previa): $ {e.subtotal.toLocaleString('es-CO')}</strong>
            <span className="block text-xs text-muted-foreground">Sin impuestos. El servidor calcula IVA, retenciones y total definitivos.</span>
          </p>
          <ListaMensajes mensajes={e.errores} />
          <BannerError mensaje={e.error} />
          <div className="flex justify-end gap-2">
            {e.claveUsada ? <Button type="button" variant="secondary" onClick={e.nuevo}>Nuevo documento</Button> : null}
            <Button type="button" onClick={() => { void e.revisar(); }} disabled={e.emitiendo || e.previsualizando}>Revisar y emitir</Button>
          </div>
        </fieldset>
      )}
      <ListaDocumentosSoporte lista={lista} />
      <Dialog open={e.confirmando} onOpenChange={(abierto) => { if (!abierto) e.cancelar(); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>Vista previa del documento soporte</DialogTitle></DialogHeader>
          {indicador}
          {e.previsualizando ? <p className="py-8 text-center text-sm text-muted-foreground">Calculando el documento en el servidor…</p> : null}
          <BannerError mensaje={e.errorVista} />
          {e.vistaPrevia ? <VistaPreviaDocumentoSoporte vista={e.vistaPrevia} /> : null}
          {e.vistaPrevia ? (
            <p className="text-xs text-muted-foreground">Revise que todo esté correcto. La emisión consume un consecutivo de la resolución, se envía a la DIAN y no se puede deshacer desde esta pantalla.</p>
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
export default function DocumentoSoporte(): React.ReactElement {
  return <VistaPantalla componente="DocumentoSoporte"><ContenidoDocumentoSoporte /></VistaPantalla>;
}
