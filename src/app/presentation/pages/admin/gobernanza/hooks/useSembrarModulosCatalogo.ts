import { useState } from 'react';
import { toast } from 'react-toastify';
import { sembrarGobernanzaModulosCatalogo } from '../gobernanzaModuloService';

/** Importa los módulos del catálogo que falten y refresca las acciones y el menú. */
export function useSembrarModulosCatalogo(
  refrescarAcciones: () => unknown,
  onMenuRefresh?: () => void | Promise<void>,
) {
  const [sembrando, setSembrando] = useState(false);

  const sembrar = async () => {
    setSembrando(true);
    try {
      const data = await sembrarGobernanzaModulosCatalogo();
      const n = data?.totalSembrados ?? 0;
      if (n > 0) toast.success(`Sembrados ${n} módulo(s) desde catálogo.`);
      else toast.info('No hubo módulos nuevos para sembrar.');
      await refrescarAcciones();
      await onMenuRefresh?.();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Error al sembrar');
    } finally {
      setSembrando(false);
    }
  };

  return { sembrando, sembrar };
}
