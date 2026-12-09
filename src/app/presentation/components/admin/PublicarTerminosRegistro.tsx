import { Button } from '@/components/ui/button';
import { useEffect, useRef } from 'react';
import { usePublicarTerminosRegistro } from '@/app/hooks/acceso/usePublicarTerminosRegistro';

/** Carga específica de términos, separada de los documentos corporativos privados. */
export default function PublicarTerminosRegistro() {
  const { archivo, setArchivo, subiendo, publicar } = usePublicarTerminosRegistro();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!archivo && input.current) input.current.value = ''; }, [archivo]);
  return (
    <section className="mx-auto mt-8 max-w-4xl space-y-3 rounded-lg border bg-card p-6">
      <h2 className="font-semibold">Términos y condiciones del registro</h2>
      <p className="text-sm text-muted-foreground">Sube un PDF de hasta 10 MB. La última versión publicada estará disponible para leer y aceptar al crear una cuenta. Las versiones anteriores se conservan.</p>
      <label className="block space-y-2 text-sm">
        <span>Documento de términos y condiciones</span>
        <input ref={input} type="file" accept="application/pdf,.pdf" disabled={subiendo} onChange={e => setArchivo(e.target.files?.[0] ?? null)} className="block w-full rounded border p-2" />
      </label>
      <Button type="button" disabled={!archivo || subiendo} onClick={() => void publicar()}>{subiendo ? 'Publicando…' : 'Publicar términos y condiciones'}</Button>
    </section>
  );
}
