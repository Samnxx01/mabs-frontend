import { useState } from 'react';
import metodoPagoService from '@/app/services/metodoPagoService';
import reglasContablesService from '@/app/services/reglasContablesService';
import { useAlcanceTenantsModal, type FuenteAlcanceTenants } from './useAlcanceTenantsModal';

type Params = Parameters<typeof useAlcanceTenantsModal>[0];

/**
 * Alcance SA / TG de los métodos de pago.
 * La fuente se declara dentro del hook para que el manifiesto de endpoints siga sus llamadas,
 * y se fija con useState para que la carga no se repita.
 */
export function useAlcanceMetodosPago(params: Params) {
  const [fuente] = useState<FuenteAlcanceTenants>(() => ({
    cargar: () => Promise.all([reglasContablesService.listarTenantsAutorizables(), metodoPagoService.obtenerAlcanceGeneral()])
      .then(([tenants, config]) => ({ tenants, tenantIds: config.tenantIds })),
    guardar: (tenantIds) => metodoPagoService.guardarAlcanceGeneral(tenantIds),
    claveRealtime: 'metodos-pago',
    mensajeGuardado: 'Alcance general de metodos de pago actualizado.',
  }));
  return useAlcanceTenantsModal(params, fuente);
}
