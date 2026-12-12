// Estado y acciones de la pestaña "Consultar desde XML".
import { useState } from 'react';
import { consultarDesdeXml, type DianConsultaXmlResponse } from '@/app/services/dianService';

/** Extracción del CUFE desde un XML UBL y consulta a la DIAN. */
export function useTabConsultarXml() {
  const [xml, setXml] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaXmlResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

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
