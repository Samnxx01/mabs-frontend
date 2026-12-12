// Estado y acciones de la pestaña de configuración de inventario.
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioComprasConfig, type InventarioConfig } from '@/app/services/inventarioService';
import { useMetodosValuacionOpciones } from '../../inventario/useMetodosValuacionOpciones';

/**
 * Método de valuación disponible y conmutador de recepción automática (optimista, se revierte si falla).
 * @param p.config Configuración cargada. @param p.actualizarConfigCompras Guardado del padre, si lo hay.
 */
export function useInventarioConfiguracionTab({ config, actualizarConfigCompras }: { config: InventarioConfig | null; actualizarConfigCompras?: (compras: InventarioComprasConfig) => Promise<void> }) {
  const {
    opciones: metodosValuacionOpciones,
    metodoActivo: metodoValuacionActivo,
    loading: cargandoMetodosValuacion,
    error: errorMetodosValuacion,
  } = useMetodosValuacionOpciones(config?.metodoValuacion);
  const metodoValuacionSeleccionado = config?.metodoValuacion ?? metodoValuacionActivo;
  const [recepcionAutomatica, setRecepcionAutomatica] = useState(false);

  useEffect(() => {
    setRecepcionAutomatica(config?.compras?.recepcionAutomatica === true);
  }, [config?.compras?.recepcionAutomatica]);

  const guardarConfigCompras = async (compras: InventarioComprasConfig): Promise<void> => {
    const previous = recepcionAutomatica;
    setRecepcionAutomatica(compras.recepcionAutomatica);
    try {
      if (actualizarConfigCompras) {
        await actualizarConfigCompras(compras);
      } else {
        await inventarioService.actualizarConfigCompras(compras);
      }
      toast.success('Configuracion de compras actualizada.');
    } catch (error) {
      setRecepcionAutomatica(previous);
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la configuracion de compras.');
    }
  };

  return {
    metodosValuacionOpciones,
    cargandoMetodosValuacion,
    errorMetodosValuacion,
    metodoValuacionSeleccionado,
    recepcionAutomatica,
    guardarConfigCompras,
  };
}
