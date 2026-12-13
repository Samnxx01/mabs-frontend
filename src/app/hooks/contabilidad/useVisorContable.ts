import React from 'react';
import inventarioService, { type VisorContable, type VisorContableParametros } from '@/app/services/inventarioService';
import { INVENTARIO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { visorContableDefecto } from '@/app/services/contabilidad/visorContableDefecto';

/** Lee y guarda la parametrización del visualizador de asientos; se recarga con los avisos de inventario. */
export function useVisorContable() {
  const [config, setConfig] = React.useState<VisorContable | null>(null);
  const [error, setError] = React.useState('');

  const cargar = React.useCallback((): Promise<void> => inventarioService.obtenerVisorContable()
    .then((visor) => {
      setConfig(visor);
      setError('');
    })
    .catch((err) => {
      setConfig((previa) => previa ?? visorContableDefecto());
      setError(err instanceof Error ? err.message : 'No se pudo cargar la parametrización del visualizador.');
    }), []);

  React.useEffect(() => {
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
