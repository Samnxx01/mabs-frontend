/** Apertura del modal y carga de lo guardado en el tenant SuperAdmin elegido. */
import { useRef, useState } from 'react';

/**
 * @param tenantSugerido Tenant ya elegido en el formulario; se consulta al abrir.
 * @param consultar Consulta de solo lectura que se hace por cada tenant.
 */
export function useConsultaTenant<T>(tenantSugerido: string, consultar: (tenantId: string) => Promise<T>) {
  const [abierto, setAbierto] = useState(false);
  const [tenantId, setTenantId] = useState('');
  const [datos, setDatos] = useState<T | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  // Solo cuenta la última consulta: cambiar de tenant deprisa no debe mostrar los datos del anterior.
  const consulta = useRef(0);

  const elegirTenant = async (id: string): Promise<void> => {
    consulta.current += 1;
    const actual = consulta.current;
    setTenantId(id);
    setDatos(null);
    setError('');
    setCargando(Boolean(id));
    if (!id) return;
    try {
      const respuesta = await consultar(id);
      if (actual === consulta.current) setDatos(respuesta);
    } catch (fallo) {
      if (actual === consulta.current) setError(fallo instanceof Error ? fallo.message : 'No se pudo cargar la información del tenant.');
    } finally {
      if (actual === consulta.current) setCargando(false);
    }
  };

  const cambiarApertura = (abrir: boolean): void => {
    setAbierto(abrir);
    // Al abrir se vuelve a consultar, para reflejar lo último guardado; al cerrar se descarta lo pendiente.
    void elegirTenant(abrir ? tenantSugerido : '');
  };

  return { abierto, cambiarApertura, tenantId, elegirTenant, datos, cargando, error };
}
