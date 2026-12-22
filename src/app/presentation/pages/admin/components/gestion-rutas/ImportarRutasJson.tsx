import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useImportarRutasJson } from '../../hooks/useImportarRutasJson';

export function ImportarRutasJson({ onImported }: { onImported: () => void }) {
  const state = useImportarRutasJson(onImported);
  if (!state.permitido) return null;
  return <>
    <Button variant="outline" onClick={() => state.setOpen(true)}><Upload className="mr-2 h-4 w-4" />Importar JSON</Button>
    <Button variant="outline" disabled={state.busy} onClick={() => void state.exportar()}
      title="Requiere sesión de superusuario. Descarga los estados de acceso sin datos de usuarios.">
      <Download className="mr-2 h-4 w-4" />Descargar diagnóstico
    </Button>
    <Dialog open={state.open} onOpenChange={(value) => { if (!state.busy) state.setOpen(value); }}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Importar rutas desde JSON</DialogTitle>
          <DialogDescription>
            Acepta el JSON exportado directamente desde MongoDB (todos los campos, jerarquía y accesos tal cual) o el formato de plantilla.
            Solo se importan las rutas nuevas: las que ya existen (mismo path, identificador o componente) se omiten y nunca se sobrescriben.
          </DialogDescription>
        </DialogHeader>
        <Label htmlFor="importar-rutas-json">Archivo JSON (máximo 5 MB)</Label>
        <Input id="importar-rutas-json" type="file" accept=".json,application/json" disabled={state.busy}
          onChange={(event) => void state.seleccionar(event.target.files?.[0])} />
        {state.busy && <p role="status">Procesando...</p>}
        {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
        {state.plan.length > 0 && <p role="status" className="text-sm">
          {state.resumen.crear} nuevas por crear · {state.resumen.existen + state.resumen.duplicadas} omitidas (ya existen) · {state.resumen.conflictos} en conflicto
        </p>}
        {state.plan.length > 0 && state.resumen.crear === 0 && state.resumen.conflictos === 0 && <p role="status" className="text-sm">
          No hay rutas nuevas para importar: todas ya existen.
        </p>}
        {state.resumen.conflictos > 0 && <p role="alert" className="text-destructive text-sm">
          Hay conflictos: resuélvelos en el archivo o en la base antes de importar.
        </p>}
        {state.plan.length > 0 && <ul className="space-y-2">{state.plan.map((item) => <li key={item.registro.path} className="rounded border p-3 text-sm">
          <p>{item.estado} · {item.registro.name}</p><p className="break-all">{item.registro.path}</p><p>{item.registro.component}</p>
          {item.detalle && <p className={item.estado === 'CONFLICTO' ? 'text-destructive' : 'text-muted-foreground'}>{item.detalle}</p>}
        </li>)}</ul>}
        {state.aplicado && <p role="status">Importación completada.</p>}
        <Button disabled={!state.puedeAplicar} onClick={() => void state.aplicar()}>Confirmar importación</Button>
      </DialogContent>
    </Dialog>
  </>;
}
