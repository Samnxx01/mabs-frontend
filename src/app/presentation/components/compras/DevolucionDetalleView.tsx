/**
 * Vista del detalle de una devolución: datos, ítems, conciliación con la nota crédito, acciones por transiciones y
 * línea de tiempo (`historialEstados`). Sin lógica: recibe el modelo de vista y callbacks (§12.1 / §12.3 punto 1).
 * EN: Return detail view.
 */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DevolucionVista, TransicionVista } from '@/app/services/compras/devolucionCompraService';
import { AccionesTransicion } from './AccionesTransicion';
import { BannerError, BannerInfo, EstadoBadge, ListaMensajes, SkeletonFilas } from './CompraUi';
import { LineaTiempoEstados } from './LineaTiempoEstados';
import { EvidenciasDevolucionView } from './EvidenciasDevolucionView';

/** Props de la sección de evidencias (las da `useEvidenciasDevolucion`). */
type PropsEvidencias = Omit<React.ComponentProps<typeof EvidenciasDevolucionView>, 'evidencias' | 'editable'>;

interface Props {
  devolucion?: DevolucionVista;
  transiciones: TransicionVista[];
  cargando: boolean;
  procesando: string | null;
  error?: string | null;
  errorAccion?: string | null;
  /** Rechazo de negocio que se informa como advertencia (p. ej. falta de stock). */
  avisoAccion?: string;
  mensajeExito?: string;
  onEjecutar: (t: TransicionVista, comentario: string) => void;
  onReintentar: () => void;
  evidencias?: PropsEvidencias;
}

export function DevolucionDetalleView({ devolucion, transiciones, cargando, procesando, error, errorAccion, avisoAccion, mensajeExito, onEjecutar, onReintentar, evidencias }: Props): React.ReactElement {
  if (cargando) return <SkeletonFilas filas={6} />;
  if (!devolucion) return <BannerError mensaje={error ?? 'No se encontró la devolución.'} onReintentar={onReintentar} />;
  return (
    <div className="space-y-4">
      <BannerError mensaje={error} onReintentar={onReintentar} />
      <BannerError mensaje={errorAccion} />
      <ListaMensajes tipo="warning" mensajes={avisoAccion ? [avisoAccion] : []} />
      <BannerInfo mensaje={mensajeExito} />
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-3 text-lg">{devolucion.numero} <EstadoBadge codigo={devolucion.estadoCodigo} /></CardTitle></CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><span className="text-muted-foreground">Bodega de salida: </span>{devolucion.bodegaSalida || '—'}</div>
          <div><span className="text-muted-foreground">Creada: </span>{devolucion.creadaTexto}</div>
          <div><span className="text-muted-foreground">Subtotal: </span>{devolucion.subtotalTexto}</div>
          <div><span className="text-muted-foreground">Total: </span><strong>{devolucion.totalTexto}</strong></div>
          {devolucion.rmaNumero ? <div><span className="text-muted-foreground">RMA: </span>{devolucion.rmaNumero}</div> : null}
          {devolucion.comprobanteTexto ? <div><span className="text-muted-foreground">Comprobante: </span>{devolucion.comprobanteTexto}</div> : null}
          <div><span className="text-muted-foreground">Notas crédito: </span>{devolucion.notasCompraIds.length}</div>
          <div><span className="text-muted-foreground">Conciliación NC: </span>{devolucion.conciliacion.conciliada ? 'Conciliada' : `Diferencia ${devolucion.conciliacion.diferenciaTexto}`}</div>
          {devolucion.observacion ? <div className="sm:col-span-2 lg:col-span-4"><span className="text-muted-foreground">Observación: </span>{devolucion.observacion}</div> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Ítems</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>SKU</TableHead><TableHead>Bodega</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Costo</TableHead><TableHead className="text-right">Subtotal</TableHead></TableRow></TableHeader>
            <TableBody>
              {devolucion.items.map((i) => (
                <TableRow key={i.clave}><TableCell>{i.sku}</TableCell><TableCell>{i.bodega}</TableCell><TableCell className="text-right">{i.cantidadTexto}</TableCell><TableCell className="text-right">{i.costoUnitarioTexto}</TableCell><TableCell className="text-right">{i.subtotalTexto}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {evidencias ? <EvidenciasDevolucionView {...evidencias} evidencias={devolucion.evidencias} editable={!devolucion.bloqueada} /> : null}

      {devolucion.bloqueada ? null : (
        <Card>
          <CardHeader><CardTitle className="text-base">Acciones</CardTitle></CardHeader>
          <CardContent><AccionesTransicion transiciones={transiciones} procesando={procesando} onEjecutar={onEjecutar} /></CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Historial</CardTitle></CardHeader>
        <CardContent>
          <LineaTiempoEstados eventos={devolucion.historial.map((h) => ({ clave: h.clave, hacia: h.hacia, accionTexto: h.accionTexto, fechaTexto: h.fechaTexto, usuario: h.usuario, detalle: h.desde ? `Desde ${h.desde}` : undefined }))} />
        </CardContent>
      </Card>
    </div>
  );
}
