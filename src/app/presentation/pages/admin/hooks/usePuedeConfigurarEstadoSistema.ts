import { useEffect, useState } from 'react';
import { getConfigEstadoSistema } from '@/app/services/estadoSistemaConfigService';
import { haySesion } from '@/app/services/sesionService';

/**
 * ¿Mostrar «Configurar» en la pantalla de estado? Lo decide el servidor: solo si deja leer la parametrización a esta
 * sesión (permiso delegable). Sin sesión no se pregunta.
 */
export function usePuedeConfigurarEstadoSistema(): boolean {
  const [puede, setPuede] = useState(false);

  useEffect(() => {
    if (!haySesion()) return undefined;
    let vigente = true;
    getConfigEstadoSistema()
      .then(() => { if (vigente) setPuede(true); })
      .catch(() => { /* sin permiso: no se muestra el botón */ });
    return () => { vigente = false; };
  }, []);

  return puede;
}
