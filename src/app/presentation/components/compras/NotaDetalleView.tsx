/**
 * Vista del detalle de una nota (datos, validación, ítems, acciones por transiciones, historial) y del resumen por
 * factura (valor original, notas aplicadas, saldo neto). Sin lógica (§12.1).
 * EN: Note detail and invoice summary views.
 */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TransicionVista } from '@/app/services/compras/devolucionCompraService';
import type { NotaVista, ResumenFactura } from '@/app/services/compras/notaCompraService';
import { AccionesTransicion } from './AccionesTransicion';
import { BannerError, EstadoBadge, ListaMensajes, SkeletonFilas } from './CompraUi';
import { LineaTiempoEstados } from './LineaTiempoEstados';

interface Props {
  nota?: NotaVista;
  transiciones: TransicionVista[];
  resumen?: ResumenFactura;
  cargando: boolean;
  procesando: string | null;
  error?: string | null;
  errorAccion?: string | null;
  onEjecutar: (t: TransicionVista) => void;
  onVerSoporte: () => void;
}

export function NotaDetalleView({ nota, transiciones, resumen, cargando, procesando, error, errorAccion, onEjecutar, onVerSoporte }: Props): React.ReactElement {
  if (cargando) return <SkeletonFilas filas={5} />;
  if (!nota) return <BannerError mensaje={error ?? 'No se encontró la nota.'} />;
  return (
    <div className="space-y-4">
      <BannerError mensaje={errorAccion} />
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-3 text-lg">{nota.numero} <EstadoBadge codigo={nota.estadoCodigo} /></CardTitle></CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><span className="text-muted-foreground">Naturaleza: </span>{nota.naturaleza}</div>
          <div><span className="text-muted-foreground">Concepto: </span>{nota.conceptoCodigo}</div>
          <div><span className="text-muted-foreground">Emisor: </span>{nota.emisor}</div>
          <div><span className="text-muted-foreground">Fecha: </span>{nota.fechaTexto}</div>
          <div><span className="text-muted-foreground">Subtotal: </span>{nota.subtotalTexto}</div>
          <div><span className="text-muted-foreground">Impuestos: </span>{nota.impuestosTexto}</div>
          <div><span className="text-muted-foreground">Total: </span><strong>{nota.totalTexto}</strong></div>
          {nota.soporteNombre ? <div className="sm:col-span-2 lg:col-span-4"><span className="text-muted-foreground">Soporte: </span><button type="button" className="underline" onClick={onVerSoporte}>{nota.soporteNombre}</button></div> : null}
          {nota.cude ? <div className="break-all sm:col-span-2 lg:col-span-4"><span className="text-muted-foreground">CUDE: </span>{nota.cude}</div> : null}
        </CardContent>
      </Card>
      {nota.inconsistente ? <ListaMensajes tipo="warning" mensajes={nota.mensajesValidacion.map((m) => m.mensaje)} /> : null}
      <Card>
        <CardHeader><CardTitle className="text-base">Acciones</CardTitle></CardHeader>
        <CardContent><AccionesTransicion transiciones={transiciones} procesando={procesando} permiteComentario={false} onEjecutar={(t) => onEjecutar(t)} /></CardContent>
      </Card>
      {resumen ? (
        <Card>
          <CardHeader><CardTitle className="text-base">Resumen de la factura</CardTitle></CardHeader>
          <CardContent className="grid gap-2 text-sm sm:grid-cols-4">
            <div><span className="text-muted-foreground">Valor original: </span>{resumen.valorOriginalTexto}</div>
            <div><span className="text-muted-foreground">Créditos: </span>{resumen.creditosTexto}</div>
            <div><span className="text-muted-foreground">Débitos: </span>{resumen.debitosTexto}</div>
            <div><span className="text-muted-foreground">Saldo neto: </span><strong>{resumen.saldoNetoTexto}</strong></div>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader><CardTitle className="text-base">Historial</CardTitle></CardHeader>
        <CardContent><LineaTiempoEstados eventos={nota.historial.map((h) => ({ clave: h.clave, hacia: h.estadoNuevo, accionTexto: h.accionTexto, fechaTexto: h.fechaTexto, usuario: h.usuario, detalle: h.comentario || undefined }))} /></CardContent>
      </Card>
    </div>
  );
}
