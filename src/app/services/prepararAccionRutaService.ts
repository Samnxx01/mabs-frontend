import { autoVinculoHabilitado } from './autoVinculoEstado';
import { obtenerEndpointsEstaticos } from './manifiestoEndpoints';
import vinculacionesAutomaticasService from './vinculacionesAutomaticasService';

export async function prepararAccionRuta(vista: string, componente: string): Promise<void> {
      if (autoVinculoHabilitado()) {
        const endpoints = await obtenerEndpointsEstaticos(componente);
        if (!endpoints.length) throw new Error(`El manifiesto de ${componente} no está disponible. Reinicia el frontend para regenerarlo.`);
        const resultado = await vinculacionesAutomaticasService.sincronizarVista(vista, endpoints);
        if (!resultado || resultado.fallidas || resultado.invalidas) {
          const motivo = resultado?.detalle.find((item) => item.estado === 'fallida' || item.estado === 'invalida')?.motivo;
          throw new Error(motivo || `No se pudieron sincronizar las APIs de ${componente}.`);
        }
      }

}
