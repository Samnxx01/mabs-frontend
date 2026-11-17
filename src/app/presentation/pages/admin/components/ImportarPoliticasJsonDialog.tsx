import { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { validarPoliticasJson, reemplazarPoliticasJson, type VistaPreviaPoliticasJson } from '@/app/services/politicasRuntimeService';
import { normalizarPoliticasJson } from '@/app/utils/normalizarPoliticasJson';

export default function ImportarPoliticasJsonDialog({ onImported }: { onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [datos, setDatos] = useState<unknown>(null);
  const [nombre, setNombre] = useState('');
  const [preview, setPreview] = useState<VistaPreviaPoliticasJson | null>(null);
  const [confirmado, setConfirmado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  const leer = async (file?: File) => {
    setDatos(null); setPreview(null); setConfirmado(false); setError(''); setNombre(file?.name || '');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json') || file.size > 2 * 1024 * 1024) { setError('Selecciona un archivo .json de hasta 2 MB.'); return; }
    setOcupado(true);
    try { setDatos(normalizarPoliticasJson(JSON.parse((await file.text()).replace(/^\uFEFF/, '')))); }
    catch (err) { setError(err instanceof SyntaxError ? 'No se pudo leer el archivo. Revisa que sea un JSON válido.' : (err as Error).message); }
    finally { setOcupado(false); }
  };
  const validar = async () => {
    setOcupado(true); setError(''); setPreview(null); setConfirmado(false);
    try { setPreview(await validarPoliticasJson(datos)); }
    catch (err) { setError((err as Error).message || 'No se pudo validar el JSON.'); }
    finally { setOcupado(false); }
  };
  const aplicar = async () => {
    if (!preview || !confirmado || ocupado) return;
    setOcupado(true); setError('');
    try {
      const resultado = await reemplazarPoliticasJson(datos, preview.revision);
      if (!resultado?.aplicada) throw new Error('El servidor no confirmó el reemplazo.');
      toast.success(`Políticas importadas: ${resultado.nuevas} nuevas, ${resultado.actualizadas} actualizadas y ${resultado.eliminadas} eliminadas.`);
      setOpen(false); setDatos(null); setPreview(null); setConfirmado(false); setNombre(''); onImported();
    } catch (err) {
      setError((err as Error).message || 'No se pudo reemplazar la colección.');
      setPreview(null); setConfirmado(false);
    } finally { setOcupado(false); }
  };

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
