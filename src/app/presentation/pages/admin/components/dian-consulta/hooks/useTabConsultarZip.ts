/** Consulta un acuse existente sin generar ni reenviar documentos. */
import { useEffect, useRef, useState } from 'react';
import { consultarEstadoZip, type DianZipEstadoResponse } from '@/app/services/dianService';
export function useTabConsultarZip() {
  const [zipKey, setZipKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianZipEstadoResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => {
    const pendiente = control.current;
    control.current = null;
    pendiente?.abort();
  }, []);
  const cambiarZipKey = (valor: string) => {
    setZipKey(valor.trim()); setResultado(null); setError(null);
  };
  const consultar = async () => {
    if (loading) return;
    if (!zipKey.trim()) { setError('Pega el ZipKey que recibiste al enviar la factura.'); return; }
    const peticion = new AbortController();
    control.current = peticion;
    setLoading(true); setError(null); setResultado(null);
    const plazo = setTimeout(() => peticion.abort(), 60000);
    try {
      const respuesta = await consultarEstadoZip(zipKey, { signal: peticion.signal });
      if (control.current === peticion) setResultado(respuesta);
    }
    catch (err: unknown) {
      if (control.current === peticion) setError(peticion.signal.aborted
        ? 'La consulta supero el tiempo de espera. Puedes consultar de nuevo el mismo ZipKey.'
        : err instanceof Error ? err.message : 'No fue posible consultar el ZipKey.');
    } finally {
      clearTimeout(plazo);
      if (control.current === peticion) { control.current = null; setLoading(false); }
    }
  };
  return { zipKey, cambiarZipKey, loading, resultado, error, consultar };
}
