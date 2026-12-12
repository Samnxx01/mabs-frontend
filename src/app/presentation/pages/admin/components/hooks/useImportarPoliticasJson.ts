// Lectura, vista previa y reemplazo de la colección de políticas desde un archivo JSON.
import { useState } from 'react';
import { toast } from 'react-toastify';
import { validarPoliticasJson, reemplazarPoliticasJson, type VistaPreviaPoliticasJson } from '@/app/services/politicasRuntimeService';
import { normalizarPoliticasJson } from '@/app/utils/normalizarPoliticasJson';

/**
 * @param onImported Aviso cuando el servidor confirma el reemplazo.
 * @returns Estado del diálogo y las acciones leer (archivo), validar y aplicar.
 */
export function useImportarPoliticasJson(onImported: () => void) {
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

  return { open, setOpen, datos, nombre, preview, confirmado, setConfirmado, ocupado, error, leer, validar, aplicar };
}
