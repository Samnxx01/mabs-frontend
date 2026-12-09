import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { useTerminosRegistro } from '@/app/hooks/acceso/useTerminosRegistro';

/** Presenta el documento publicado y una aceptación explícita antes de crear la cuenta. */
export default function TerminosRegistro({ terminos }: { terminos: ReturnType<typeof useTerminosRegistro> }) {
  const [abierto, setAbierto] = useState(false);
  const { documento, cargando, error, aceptado, setAceptado, reintentar } = terminos;
  return (
    <div className="space-y-2 rounded-md border border-border bg-background/60 p-3 text-sm">
      {cargando ? <p role="status">Cargando términos y condiciones…</p> : error ? (
        <div role="alert"><p>{error}</p><Button type="button" variant="link" onClick={reintentar}>Reintentar</Button></div>
      ) : !documento ? <p role="status">Los términos y condiciones aún no están disponibles.</p> : (
        <>
          <button type="button" className="text-primary underline underline-offset-4" onClick={() => setAbierto(true)}>Leer términos y condiciones</button>
          <label className="flex cursor-pointer items-start gap-2">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-primary" required checked={aceptado} onChange={e => setAceptado(e.target.checked)} />
            <span>He leído y acepto los términos y condiciones.</span>
          </label>
          <Dialog open={abierto} onOpenChange={setAbierto}>
            <DialogContent className="max-w-4xl">
              <DialogHeader><DialogTitle>Términos y condiciones</DialogTitle></DialogHeader>
              <object data={`data:application/pdf;base64,${documento.data}`} type="application/pdf" className="h-[60dvh] w-full" aria-label="Términos y condiciones">
                <p>Tu navegador no permite visualizar el PDF. Puedes descargarlo para leerlo.</p>
              </object>
              <a className="text-primary underline" href={`data:application/pdf;base64,${documento.data}`} download={documento.nombre}>Descargar términos y condiciones</a>
              <Button type="button" onClick={() => setAbierto(false)}>Volver al registro</Button>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
