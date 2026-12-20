/**
 * Asocia un modal con la vista que autoriza sus APIs, solo mientras está abierto: registra el componente como
 * consumidor con la ruta tal como está guardada en la base (la suya o, si no tiene, la del tablero Pipeline B)
 * y sincroniza sus endpoints antes de habilitar las acciones.
 */
import { useEffect, useState } from 'react';
import { leerRutasAutorizadas } from '@/app/hooks/compras/useVistaPestana';
import { vistaDePestana } from '@/app/services/compras/vistasConfigDevolucion';
import { registrarConsumidor } from '@/app/services/grabadoraEndpoints';
import { prepararAccionRuta } from '@/app/services/prepararAccionRutaService';

const PANTALLA_PIPELINE_B = 'DashboardPipelineBComision';

export function useConsumidorModal(componente: string, abierto: boolean): { listo: boolean; aviso: string | null } {
  const [estado, setEstado] = useState<{ listo: boolean; aviso: string | null }>({ listo: false, aviso: null });

  useEffect(() => {
    if (!abierto) return;
    let activo = true;
    let liberar: (() => void) | undefined;
    const preparar = async (): Promise<string | null> => {
      const resuelta = vistaDePestana(await leerRutasAutorizadas(), componente, PANTALLA_PIPELINE_B);
      if (!activo) return null;
      if (!resuelta.vista) return `No hay una ruta registrada con el componente ${PANTALLA_PIPELINE_B}.`;
      liberar = registrarConsumidor(componente, resuelta.vista);
      await prepararAccionRuta(resuelta.vista, resuelta.componente);
      return null;
    };
    void preparar()
      .catch((error) => (error instanceof Error ? error.message : 'No se pudieron sincronizar las APIs.'))
      // Un fallo al sincronizar no bloquea el modal: el backend sigue siendo quien autoriza.
      .then((aviso) => { if (activo) setEstado({ listo: true, aviso }); });
    return () => {
      activo = false;
      liberar?.();
      setEstado({ listo: false, aviso: null });
    };
  }, [componente, abierto]);

  return estado;
}
