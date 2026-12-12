import { useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { consultarConfiguracionDiagnostico, type ConfiguracionDiagnostico } from '@/app/services/configuracionDiagnosticoService';
import { useDominiosRealtime } from '@/app/realtime/useDominiosRealtime';

/**
 * Consulta el estado de parametrización del diagnóstico y lo mantiene al día.
 * @param actualizacion Marca de la última verificación; al cambiar se vuelve a consultar.
 * @returns Usuario, datos consultados e indicador de fallo.
 */
export function useEstadoParametrosDiagnostico(actualizacion?: number) {
  const { user } = useAuth();
  const [datos, setDatos] = useState<ConfiguracionDiagnostico | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vigente = true;
    if (!user) { setDatos(null); return; }
    setError(false);
    void consultarConfiguracionDiagnostico().then(data => { if (vigente) setDatos(data); })
      .catch(() => { if (vigente) { setDatos(null); setError(true); } });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo se vuelve a consultar al cambiar la sesión (correo) o la señal de actualización; incluir `user` repetiría la petición en cada render
  }, [user?.correo, actualizacion]);

  // Cambio de parámetros en otra sesión: se actualiza sin borrar lo mostrado si la consulta falla.
  useDominiosRealtime(async () => {
    if (!user) return;
    const data = await consultarConfiguracionDiagnostico();
    setError(false);
    setDatos(data);
  }, ['dominios']);

  return { user, datos, error };
}
