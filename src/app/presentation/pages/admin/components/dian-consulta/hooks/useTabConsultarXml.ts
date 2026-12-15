// Estado y acciones de la pestaña "Consultar desde XML".
import { useState } from 'react';
import { consultarDesdeXml, type DianConsultaXmlResponse } from '@/app/services/dianService';
import { notificarError } from '@/app/hooks/compras/useToastError';

/** Extracción del CUFE desde un XML UBL y consulta a la DIAN. */
export function useTabConsultarXml() {
  const [xml, setXml] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaXmlResponse | null>(null);
  const [error, setErrorBase] = useState<string | null>(null);
  /** El error se pinta en el recuadro y también sale como toast. */
  const setError = (mensaje: string | null) => {
    setErrorBase(mensaje);
    if (mensaje) notificarError(mensaje);
  };

  const handleConsultar = async () => {
    if (!xml.trim()) {
      setError('Pega el contenido XML de la factura.');
      return;
    }
    setLoading(true);
    setError(null);
    setResultado(null);
    try {
      const res = await consultarDesdeXml(xml.trim());
      setResultado(res);
      if (res.data?.mensajeError) notificarError(`Error DIAN: ${res.data.mensajeError}`);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error al procesar el XML o consultar DIAN');
    } finally {
      setLoading(false);
    }
  };

  return {
    xml,
    setXml,
    loading,
    resultado,
    error,
    handleConsultar,
  };
}
