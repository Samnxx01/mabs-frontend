import { useEffect, useState } from 'react';
import {
  configuracionDeCompilacion,
  obtenerConfiguracionPublica,
  type ConfiguracionPublica,
} from '@/app/services/configuracionPublicaService';

/** Configuración pública en ejecución; `cargada` indica que ya respondió el backend (o falló y quedó el respaldo). */
export function useConfiguracionPublica(): ConfiguracionPublica & { cargada: boolean } {
  const [estado, setEstado] = useState(() => ({ ...configuracionDeCompilacion(), cargada: false }));
  useEffect(() => {
    let montado = true;
    void obtenerConfiguracionPublica().then((valores) => { if (montado) setEstado({ ...valores, cargada: true }); });
    return () => { montado = false; };
  }, []);
  return estado;
}
