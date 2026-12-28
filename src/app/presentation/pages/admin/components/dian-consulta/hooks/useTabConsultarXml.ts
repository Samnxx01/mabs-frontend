// Estado y acciones de la pestaña "Consultar desde XML": facturación propia (sin descargar XML del portal DIAN) y XML pegado.
import { useCallback, useState } from 'react';
import { consultarDesdeXml, type DianConsultaXmlResponse } from '@/app/services/dianService';
import { notificarError } from '@/app/hooks/compras/useToastError';
import type { OrigenConsulta } from '@/app/utils/dian/flujosConsultaDian';
import { useFacturacionDian } from './useFacturacionDian';

/** Extracción del CUFE desde un XML UBL (o desde una factura del listado) y consulta a la DIAN. */
export function useTabConsultarXml() {
  const [xml, setXml] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaXmlResponse | null>(null);
  /** Por dónde se consultó el resultado visible (XML pegado, CUFE o ZipKey) y su número de factura. */
  const [origen, setOrigen] = useState<OrigenConsulta>({ via: 'XML' });
  const [error, setErrorBase] = useState<string | null>(null);
  /** El error se pinta en el recuadro y también sale como toast. */
  const setError = useCallback((mensaje: string | null) => {
    setErrorBase(mensaje);
    if (mensaje) notificarError(mensaje);
  }, []);
  /** Resultado de una factura del listado: mismo bloque de resultado que el XML pegado. */
  const mostrarResultado = useCallback((res: DianConsultaXmlResponse, desde: OrigenConsulta) => {
    setErrorBase(null);
    setOrigen(desde);
    setResultado(res);
    if (res.data?.mensajeError) notificarError(`Error DIAN: ${res.data.mensajeError}`);
  }, []);
  const facturacion = useFacturacionDian(mostrarResultado, setError);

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
      setOrigen({ via: 'XML' });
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
    origen,
    error,
    handleConsultar,
    facturacion,
  };
}
