/**
 * POS electrónico: venta de mostrador que emite el documento equivalente electrónico tiquete POS (tipo 20, Resolución
 * DIAN 000165 de 2023) en lugar de la factura electrónica de venta. Pantalla aparte del POS de mostrador: comparte el
 * turno y la caja (el cierre concilia ambos), descarga inventario y aplica las reglas de caja. «Revisar y emitir» pide
 * la vista previa al servidor (impuestos por reglas contables, total y cambio) y solo desde ella se emite. Solo opera en
 * producción.
 * EN: POS electronic screen: server preview first, then issue the DIAN POS document; production only.
 */
import { Lock } from 'lucide-react';
import { useCallback } from 'react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import { useDocumentosPos } from '@/app/hooks/pos/useDocumentosPos';
import { useTurnoPosElectronico } from '@/app/hooks/pos/useTurnoPosElectronico';
import { useAutorizacionSupervisorPos } from '@/app/hooks/pos/useAutorizacionSupervisorPos';
import { useEnvioDianCajaPos } from '@/app/hooks/pos/useEnvioDianCajaPos';
import { useEnvioDocumentoPos } from '@/app/hooks/pos/useEnvioDocumentoPos';
import { useVentaPosElectronico } from '@/app/hooks/pos/useVentaPosElectronico';
import { BannerError, BannerInfo, EncabezadoPantalla } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import EntornoDianIndicador from '@/app/presentation/components/compras/EntornoDianIndicador';
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import AperturaTurnoPosElectronico from '@/app/presentation/components/pos-electronico/AperturaTurnoPosElectronico';
import CarritoPosElectronico from '@/app/presentation/components/pos-electronico/CarritoPosElectronico';
import CierreTurnoPosElectronicoDialog from '@/app/presentation/components/pos-electronico/CierreTurnoPosElectronicoDialog';
import SupervisorPinPosDialog from '@/app/presentation/components/pos-electronico/SupervisorPinPosDialog';
import CobroPosElectronico from '@/app/presentation/components/pos-electronico/CobroPosElectronico';
import EnvioDianCajaPos from '@/app/presentation/components/pos-electronico/EnvioDianCajaPos';
import DocumentoPosEmitidoPanel from '@/app/presentation/components/pos-electronico/DocumentoPosEmitidoPanel';
import ListaDocumentosPos from '@/app/presentation/components/pos-electronico/ListaDocumentosPos';
import VistaPreviaPosElectronico from '@/app/presentation/components/pos-electronico/VistaPreviaPosElectronico';

function ContenidoPosElectronico(): React.ReactElement {
  // Diálogo de supervisor (PIN o link remoto) para apertura y cierre; la venta no pide PIN.
  const supervisor = useAutorizacionSupervisorPos();
  const t = useTurnoPosElectronico(supervisor);
  const lista = useDocumentosPos(t.turno?._id ?? null);
  const { recargar } = lista;
  const { refrescarTurno } = t;
  const alEmitir = useCallback(() => { recargar(); void refrescarTurno(); }, [recargar, refrescarTurno]);
  const { scanRef, ...v } = useVentaPosElectronico({ turnoId: t.turno?._id ?? null, cajaId: t.cajaDelTurno?._id ?? null, alEmitir });
  const { actualizarDocumento } = v;
  const { recargar: recargarTurno } = t;
  // Envío a la DIAN: el modo de la caja (cambio con PIN de supervisor) y el envío manual de un tiquete.
  const envioCaja = useEnvioDianCajaPos(t.cajaDelTurno, useCallback(() => { void recargarTurno(); }, [recargarTurno]));
  const envio = useEnvioDocumentoPos(useCallback((d) => { actualizarDocumento(d); recargar(); }, [actualizarDocumento, recargar]));
  const entorno = useEntornoDian();
  const indicador = <EntornoDianIndicador entorno={entorno.entorno} error={entorno.error} cargando={entorno.cargando} avisos={entorno.avisos} />;

  if (t.cargando) return <Precarga mensaje="Cargando POS electrónico" />;
  return (
    <div className="space-y-4 p-4">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.posElectronico} titulo="POS electrónico" descripcion="Venta de mostrador con documento equivalente electrónico tiquete POS (DIAN)." />
      {indicador}
      <BannerInfo tipo="info" mensaje="El tiquete POS solo se emite en producción y requiere una resolución DIAN de tipo POS con su código de secuencia y los datos del fabricante del software." />
      {!t.turno ? <AperturaTurnoPosElectronico t={t} /> : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm">
              <Badge>Turno abierto</Badge>
              <span>{t.cajaDelTurno ? `${t.cajaDelTurno.codigo} — ${t.cajaDelTurno.bodega}` : ''}</span>
              <span className="text-muted-foreground">{t.turno.totales.cantidadVentas} ventas · $ {t.turno.totales.ventas.toLocaleString('es-CO')}</span>
              {t.cajaDelTurno ? <EnvioDianCajaPos e={envioCaja} /> : null}
            </div>
            <Button variant="outline" onClick={t.abrirCierre}><Lock className="mr-2 h-4 w-4" /> Cerrar turno</Button>
          </div>
          <BannerError mensaje={v.resultado.error} />
          {v.resultado.documento ? <DocumentoPosEmitidoPanel key={v.resultado.documento.id} documento={v.resultado.documento} aviso={v.resultado.aviso} onNueva={v.nuevaVenta}
              onEnviar={() => { if (v.resultado.documento) void envio.enviar(v.resultado.documento.id); }} enviando={envio.enviandoId !== null} /> : (
            <fieldset disabled={v.emitiendo} className="grid gap-4 lg:grid-cols-3">
              <CarritoPosElectronico v={v} scanRef={scanRef} />
              <CobroPosElectronico v={v} />
            </fieldset>
          )}
          <ListaDocumentosPos lista={lista} envio={envio} />
        </>
      )}
      <CierreTurnoPosElectronicoDialog t={t} />
      <SupervisorPinPosDialog s={supervisor} ocupado={t.ocupado} />
      <Dialog open={v.vista.abierta} onOpenChange={(abierto) => { if (!abierto) v.cancelar(); }}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader><DialogTitle>Vista previa del tiquete POS</DialogTitle></DialogHeader>
          {indicador}
          {v.vista.cargando ? <p className="py-8 text-center text-sm text-muted-foreground">Calculando el tiquete en el servidor…</p> : null}
          <BannerError mensaje={v.vista.error} />
          {v.vista.datos ? <VistaPreviaPosElectronico vista={v.vista.datos} onCompletar={v.completarConEfectivo} /> : null}
          {v.vista.datos ? (
            <p className="text-xs text-muted-foreground">La emisión descarga el inventario, consume un consecutivo de la resolución POS y no se puede deshacer desde esta pantalla. {envioCaja.actual === 'AUTOMATICO' ? 'Esta caja envía el tiquete a la DIAN al emitir.' : 'Esta caja está en envío manual: el tiquete se envía después con «Enviar a la DIAN».'}</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={v.cancelar} disabled={v.emitiendo}>Volver y corregir</Button>
            <Button type="button" onClick={() => { void v.emitir(); }}
              disabled={!v.vista.datos || v.vista.datos.faltante > 0 || v.emitiendo || v.vista.cargando || entorno.cargando}>
              {v.emitiendo ? 'Emitiendo…' : 'Todo correcto, emitir'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function PosElectronico(): React.ReactElement {
  return <VistaPantalla componente="PosElectronico"><ContenidoPosElectronico /></VistaPantalla>;
}
