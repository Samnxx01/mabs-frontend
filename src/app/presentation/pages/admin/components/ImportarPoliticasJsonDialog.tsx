import { Upload, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useImportarPoliticasJson } from './hooks/useImportarPoliticasJson';

export default function ImportarPoliticasJsonDialog({ onImported }: { onImported: () => void }) {
  const { open, setOpen, datos, nombre, preview, confirmado, setConfirmado, ocupado, error, leer, validar, aplicar } = useImportarPoliticasJson(onImported);

  return <>
    <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}><Upload className="mr-2 h-4 w-4" /> Importar JSON</Button>
    <Dialog open={open} onOpenChange={(value) => { if (!ocupado) setOpen(value); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle>Reemplazar políticas desde JSON</DialogTitle><DialogDescription>Reemplaza la colección politicasruntime. Requiere el rol DIOS activo del tenant raíz. Los catálogos se conservan.</DialogDescription></DialogHeader>
      <div className="space-y-4">
        <label className="block space-y-2 text-sm"><span>Archivo JSON · máximo 2 MB / 500 políticas</span><Input type="file" accept=".json,application/json" disabled={ocupado} onChange={(event) => void leer(event.target.files?.[0])} /></label>
        <p className="text-xs text-muted-foreground">Formato: un array de políticas o un objeto con la propiedad politicas. Admite exportaciones de MongoDB con $oid y $date. Cada política debe contener codigo, dominio, tipo, efecto y scope.tipo; sus referencias deben existir en los catálogos.</p>
        {error && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {preview && <div className="space-y-3 rounded-lg border p-4 text-sm">
          <p className="break-all font-medium">{nombre}</p>
          <dl className="grid grid-cols-2 gap-2"><dt>Registros actuales</dt><dd>{preview.actuales}</dd><dt>Registros del archivo</dt><dd>{preview.recibidas}</dd><dt>Nuevos</dt><dd>{preview.nuevas}</dd><dt>Actualizados</dt><dd>{preview.actualizadas}</dd><dt>Eliminados</dt><dd className="font-semibold text-destructive">{preview.eliminadas}</dd></dl>
          <details><summary className="cursor-pointer">Ver códigos del archivo</summary><ul className="mt-2 max-h-40 overflow-y-auto">{preview.codigos.map((codigo, index) => <li key={`${codigo}-${index}`}>{codigo}</li>)}</ul></details>
          <label className="flex items-start gap-2"><Checkbox checked={confirmado} disabled={ocupado} onCheckedChange={(value) => setConfirmado(value === true)} /><span>Confirmo que el archivo reemplazará las políticas actuales y eliminará las {preview.eliminadas} que no estén incluidas.</span></label>
        </div>}
      </div>
      <DialogFooter><Button variant="outline" disabled={ocupado} onClick={() => setOpen(false)}>Cancelar</Button><Button variant="outline" disabled={ocupado || !datos} onClick={() => void validar()}>Validar JSON</Button><Button variant="destructive" disabled={ocupado || !preview || !confirmado} onClick={() => void aplicar()}>{ocupado && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Reemplazar colección</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
