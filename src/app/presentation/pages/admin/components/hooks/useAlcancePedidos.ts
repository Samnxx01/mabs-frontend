import { useState } from 'react';
import { getCarritoAdminAlcanceVisualizacion, putCarritoAdminAlcanceVisualizacion } from '@/app/services/admin/alcancePedidosModalService';
import { useAlcanceTenantsModal, type FuenteAlcanceTenants } from './useAlcanceTenantsModal';

type Params = Parameters<typeof useAlcanceTenantsModal>[0];

/**
 * Alcance SA / TG de los pedidos aprobados.
 * La fuente se declara dentro del hook para que el manifiesto de endpoints siga sus llamadas,
 * y se fija con useState para que la carga no se repita.
 */
export function useAlcancePedidos(params: Params) {
  const [fuente] = useState<FuenteAlcanceTenants>(() => ({
    cargar: () => getCarritoAdminAlcanceVisualizacion(),
    guardar: (tenantIds) => putCarritoAdminAlcanceVisualizacion(tenantIds),
    claveRealtime: 'alcance-pedidos',
    mensajeGuardado: 'Alcance de pedidos y seguimiento actualizado.',
  }));
  return useAlcanceTenantsModal(params, fuente);
}
