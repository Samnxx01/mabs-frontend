import { useEffect, useState } from 'react';

import {
  lanzarReplicaAhora,
  suscribirSeguimientoReplica,
  type VistaSeguimiento,
} from '@/app/services/seguimientoReplicaService';

/** Estado del panel de seguimiento de la réplica hijo → padre. */
export function useSeguimientoReplica() {
  const [vista, setVista] = useState<VistaSeguimiento>({ datos: null, error: null });
  const [iniciando, setIniciando] = useState(false);

  useEffect(() => suscribirSeguimientoReplica(setVista), []);

  const lanzar = async () => {
    setIniciando(true);
    try {
      await lanzarReplicaAhora();
    } finally {
      setIniciando(false);
    }
  };

  return {
    actual: vista.datos?.actual ?? null,
    historial: vista.datos?.historial ?? [],
    error: vista.error,
    iniciando,
    lanzar,
  };
}
