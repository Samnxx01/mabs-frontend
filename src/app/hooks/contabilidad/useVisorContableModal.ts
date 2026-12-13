import React from 'react';
import { toast } from 'react-toastify';
import type { CodigoTotalVisor, TotalVisorContable, VisorContable, VisorContableParametros } from '@/app/services/inventarioService';

const aBorrador = ({ periodo, anios: _anios, ...parametros }: VisorContable): VisorContableParametros => ({
  ...parametros,
  anioFijo: parametros.anioFijo ?? periodo.anio,
  mesFijo: parametros.mesFijo ?? periodo.mes,
  totales: parametros.totales.map((total) => ({ ...total })),
});

/** Borrador del modal de parametrización; la validación definitiva la hace el backend. */
export function useVisorContableModal(
  config: VisorContable,
  guardarVisor: (parametros: VisorContableParametros) => Promise<void>,
) {
  const [abierto, setAbierto] = React.useState(false);
  const [borrador, setBorrador] = React.useState<VisorContableParametros>(() => aBorrador(config));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');

  const abrir = () => {
    setBorrador(aBorrador(config));
    setError('');
    setAbierto(true);
  };

  const cambiar = (cambios: Partial<VisorContableParametros>) => setBorrador((previo) => ({ ...previo, ...cambios }));

  const cambiarTotal = (codigo: CodigoTotalVisor, cambios: Partial<TotalVisorContable>) => setBorrador((previo) => ({
    ...previo,
    totales: previo.totales.map((total) => (total.codigo === codigo ? { ...total, ...cambios } : total)),
  }));

  const guardar = async () => {
    setSaving(true);
    setError('');
    try {
      await guardarVisor(borrador);
      toast.success('Parametrización del visualizador guardada.');
      setAbierto(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la parametrización.');
    } finally {
      setSaving(false);
    }
  };

  return { abierto, setAbierto, abrir, borrador, cambiar, cambiarTotal, guardar, saving, error };
}
