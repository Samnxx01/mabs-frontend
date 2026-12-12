import React from 'react';
import inventarioService, { type VisorContable, type VisorContableParametros } from '@/app/services/inventarioService';
import { INVENTARIO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { visorContableDefecto } from '../asientos/visorContableDefecto';

/** Lee y guarda la parametrización del visualizador de asientos; se recarga con los avisos de inventario. */
export function useVisorContable() {
  const [config, setConfig] = React.useState<VisorContable | null>(null);
  const [error, setError] = React.useState('');

  const cargar = React.useCallback(async () => {
    try {
      setConfig(await inventarioService.obtenerVisorContable());
      setError('');
    } catch (err) {
      setConfig((previa) => previa ?? visorContableDefecto());
      setError(err instanceof Error ? err.message : 'No se pudo cargar la parametrización del visualizador.');
    }
  }, []);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
    const refrescar = () => { void cargar(); };
    window.addEventListener(INVENTARIO_BROWSER_EVENT, refrescar);
    return () => window.removeEventListener(INVENTARIO_BROWSER_EVENT, refrescar);
  }, [cargar]);

  const guardar = React.useCallback(async (parametros: VisorContableParametros) => {
    setConfig(await inventarioService.guardarVisorContable(parametros));
    setError('');
  }, []);

  const efectiva = React.useMemo(() => config ?? visorContableDefecto(), [config]);

  return { config: efectiva, listo: config !== null, error, guardar };
}

export type EstadoVisorContable = ReturnType<typeof useVisorContable>;
