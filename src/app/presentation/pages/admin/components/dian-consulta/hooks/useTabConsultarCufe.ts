// Estado y acciones de la pestaña "Consultar CUFE".
import { useState } from 'react';
import { consultarCufe, type DianConsultaCufeResponse } from '@/app/services/dianService';

/** Consulta del estado DIAN por CUFE, escrito o escaneado desde el QR. */
export function useTabConsultarCufe() {
  const [cufe, setCufe] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaCufeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scannerAbierto, setScannerAbierto] = useState(false);

  const handleConsultar = async () => {
    if (cufe.trim().length !== 96) {
      setError('El CUFE debe tener exactamente 96 caracteres hexadecimales.');
      return;
    }
    setLoading(true);
    setError(null);
    setResultado(null);
    try {
      const res = await consultarCufe(cufe.trim());
      setResultado(res);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error al consultar DIAN');
    } finally {
      setLoading(false);
    }
  };

  const handleCufeEscaneado = (cufeDetectado: string) => {
    setScannerAbierto(false);
    setCufe(cufeDetectado);
    setError(null);
    setResultado(null);
  };

  return {
    cufe,
    setCufe,
    loading,
    resultado,
    error,
    scannerAbierto,
    setScannerAbierto,
    handleConsultar,
    handleCufeEscaneado,
  };
}
