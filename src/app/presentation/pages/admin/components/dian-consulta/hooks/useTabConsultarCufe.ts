// Estado y acciones de la pestaña "Consultar CUFE".
import { useState } from 'react';
import { consultarCufe, motivoCufeInvalido, normalizarCufe, type DianConsultaCufeResponse } from '@/app/services/dianService';

/** Consulta del estado DIAN por CUFE, escrito o escaneado desde el QR. */
export function useTabConsultarCufe() {
  const [cufe, setCufe] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<DianConsultaCufeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scannerAbierto, setScannerAbierto] = useState(false);

  const handleConsultar = async () => {
    const motivo = motivoCufeInvalido(cufe);
    if (motivo) {
      setError(motivo);
      return;
    }
    setLoading(true);
    setError(null);
    setResultado(null);
    try {
      const res = await consultarCufe(cufe);
      setResultado(res);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Error al consultar DIAN');
    } finally {
      setLoading(false);
    }
  };

  const handleCufeEscaneado = (cufeDetectado: string) => {
    setScannerAbierto(false);
    setCufe(normalizarCufe(cufeDetectado));
    setError(null);
    setResultado(null);
  };

  /** Cada cambio (escrito o pegado) se guarda sin espacios ni caracteres invisibles. */
  const cambiarCufe = (valor: string) => setCufe(normalizarCufe(valor));

  return {
    cufe,
    cambiarCufe,
    loading,
    resultado,
    error,
    scannerAbierto,
    setScannerAbierto,
    handleConsultar,
    handleCufeEscaneado,
  };
}
