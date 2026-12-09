import { useState } from 'react';
import { toast } from 'react-toastify';
import { publicarTerminosRegistro } from '@/app/services/terminosRegistroService';

/** Coordina carga administrativa; la autorización definitiva se comprueba en el servidor. */
export function usePublicarTerminosRegistro() {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const publicar = async () => {
    if (!archivo || subiendo) return;
    if (archivo.type !== 'application/pdf' || archivo.size > 10 * 1024 * 1024) {
      toast.error('Selecciona un PDF de hasta 10 MB.'); return;
    }
    setSubiendo(true);
    try { await publicarTerminosRegistro(archivo); setArchivo(null); toast.success('Términos y condiciones publicados para el registro.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudieron publicar los términos.'); }
    finally { setSubiendo(false); }
  };
  return { archivo, setArchivo, subiendo, publicar };
}
