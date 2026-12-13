import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { TablaVistaContable } from '@/app/services/contabilidad/contabilidadTipos';

/** Tabla de presentación: recibe cadenas y acciones resueltas; no suma ni decide permisos o transiciones. */
export default function TablaContable({ modelo, accion }: { modelo: TablaVistaContable; accion?: (id: string, clave: string) => void }) {
  return <div className="overflow-x-auto rounded-md border border-border"><Table><TableHeader><TableRow>{modelo.columnas.map((c) => <TableHead key={c}>{c}</TableHead>)}<TableHead>Acciones</TableHead></TableRow></TableHeader><TableBody>
    {modelo.filas.map((r) => <TableRow key={r.id}>{r.celdas.map((c, i) => <TableCell key={i} className="max-w-64 break-words text-sm">{c}</TableCell>)}<TableCell><div className="flex flex-wrap gap-1">{r.acciones.map((a) => <Button key={a.clave} type="button" size="sm" variant="outline" disabled={a.deshabilitada} onClick={() => accion?.(r.id, a.clave)}>{a.etiqueta}</Button>)}</div></TableCell></TableRow>)}
  </TableBody></Table>{!modelo.filas.length ? <p className="p-5 text-center text-sm text-muted-foreground">No hay registros para esta selección.</p> : null}</div>;
}
