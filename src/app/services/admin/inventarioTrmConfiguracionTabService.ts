// Servicio HTTP de InventarioTrmConfiguracionTab.tsx (extraído del componente para centralizar las llamadas).
import { axiosClient } from '@/app/services/api';

/** Consulta la API externa de TRM; devuelve la respuesta sin lanzar por estado HTTP (lo valida el llamador). */
export const getFuenteTrmExterna = (url: string) =>
    axiosClient.get(url, { validateStatus: () => true });
