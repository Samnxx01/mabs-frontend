import { Upload } from 'lucide-react';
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
    <Dialog open={state.open} onOpenChange={(value) => { if (!state.busy) state.setOpen(value); }}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Importar rutas desde JSON</DialogTitle>
          <DialogDescription>Revisa los registros antes de importar. Se conservan los nodos, accesos y autor del formulario de referencia.</DialogDescription>
        </DialogHeader>
        <Label htmlFor="importar-rutas-json">Archivo JSON (máximo 128 KB)</Label>
        <Input id="importar-rutas-json" type="file" accept=".json,application/json" disabled={state.busy}
          onChange={(event) => void state.seleccionar(event.target.files?.[0])} />
        {state.busy && <p role="status">Procesando...</p>}
        {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
        {state.plan.length > 0 && <ul className="space-y-2">{state.plan.map((item) => <li key={item.registro.path} className="rounded border p-3 text-sm">
          <p>{item.estado} · {item.registro.name}</p><p className="break-all">{item.registro.path}</p><p>{item.registro.component}</p>
        </li>)}</ul>}
        {state.aplicado && <p role="status">Importación completada.</p>}
        <Button disabled={state.busy || !state.plan.length || state.aplicado} onClick={() => void state.aplicar()}>Confirmar importación</Button>
      </DialogContent>
    </Dialog>
  </>;
}
