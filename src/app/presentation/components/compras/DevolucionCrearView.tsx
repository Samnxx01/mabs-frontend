/**
 * Formulario "crear devolución desde recepción" (§12.3 punto 1). Precarga lo disponible por ítem que entrega la API;
 * la cantidad máxima es el menor entre lo pendiente y el kardex (validación anticipada; la regla real vive en el backend).
 * Sin lógica: valores y handlers llegan del hook.
 * EN: Create-return-from-reception form view.
 */
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import type { DisponibleItemVista } from '@/app/services/compras/devolucionCompraService';
import type { FilaCatalogo } from '@/app/services/compras/catalogosDevolucionService';
import { Campo, CampoSelect, ListaMensajes, SkeletonFilas } from './CompraUi';

interface Props {
  recepciones: Array<{ id: string; etiqueta: string }>;
  tipos: FilaCatalogo[];
  motivos: FilaCatalogo[];
  disponible: Array<DisponibleItemVista & { maximo: number; aviso: string }>;
  cargandoDisponible: boolean;
  valores: { recepcionId: string; tipoDevolucionId: string; motivoId: string; observacion: string; cantidades: Record<number, string> };
  subtotalTexto: string;
  errores: string[];
  guardando: boolean;
  onRecepcion: (id: string) => void;
  onTipo: (id: string) => void;
  onMotivo: (id: string) => void;
  onObservacion: (t: string) => void;
  onCantidad: (indice: number, valor: string) => void;
  onCrear: () => void;
  onCancelar: () => void;
}

export function DevolucionCrearView(p: Props): React.ReactElement {
  const opciones = (filas: FilaCatalogo[]) => filas.map((f) => ({ valor: f.id, etiqueta: String(f.datos.nombre ?? f.datos.codigo ?? f.id) }));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <CampoSelect etiqueta="Recepción de origen" valor={p.valores.recepcionId} opciones={p.recepciones.map((r) => ({ valor: r.id, etiqueta: r.etiqueta }))} onCambio={p.onRecepcion} />
        <CampoSelect etiqueta="Tipo de devolución" valor={p.valores.tipoDevolucionId} opciones={opciones(p.tipos)} onCambio={p.onTipo} />
        <CampoSelect etiqueta="Motivo" valor={p.valores.motivoId} opciones={opciones(p.motivos)} onCambio={p.onMotivo} />
      </div>
      {p.valores.recepcionId ? (
        p.cargandoDisponible ? <SkeletonFilas /> : (
          <Table>
            <TableHeader><TableRow><TableHead>SKU</TableHead><TableHead className="text-right">Por devolver (recepción)</TableHead><TableHead className="text-right">En kardex</TableHead><TableHead className="text-right">Costo</TableHead><TableHead className="w-40">Cantidad a devolver</TableHead></TableRow></TableHeader>
            <TableBody>
              {p.disponible.map((d) => (
                <TableRow key={d.recepcionItemIndex}>
                  <TableCell>{d.sku}</TableCell>
                  <TableCell className="text-right">{d.disponibleTexto}</TableCell>
                  <TableCell className="text-right">{d.existenciaTexto}</TableCell>
                  <TableCell className="text-right">{d.costoUnitarioTexto}</TableCell>
                  <TableCell>
                    <input
                      type="number" min={0} max={d.maximo} step="any" disabled={d.maximo <= 0}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                      value={p.valores.cantidades[d.recepcionItemIndex] ?? ''}
                      onChange={(e) => p.onCantidad(d.recepcionItemIndex, e.target.value)}
                      aria-label={`Cantidad de ${d.sku}`}
                      aria-invalid={Boolean(d.aviso)}
                    />
                    {d.aviso ? <p role="status" className="mt-1 text-xs text-amber-700 dark:text-amber-400">{d.aviso}</p> : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      ) : <p className="text-sm text-muted-foreground">Seleccione una recepción para ver lo devolvible.</p>}
      <Campo etiqueta="Observación"><Textarea rows={2} value={p.valores.observacion} onChange={(e) => p.onObservacion(e.target.value)} /></Campo>
      <ListaMensajes tipo="warning" mensajes={p.errores} />
      <div className="flex items-center justify-between">
        <span className="text-sm">Subtotal estimado: <strong>{p.subtotalTexto}</strong></span>
        <div className="flex gap-2">
          <Button variant="outline" onClick={p.onCancelar} disabled={p.guardando}>Cancelar</Button>
          <Button onClick={p.onCrear} disabled={p.guardando}>{p.guardando ? 'Creando…' : 'Crear borrador'}</Button>
        </div>
      </div>
    </div>
  );
}
