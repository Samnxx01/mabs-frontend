/** Ítems del menú desplegable de usuario según menu-tags. */
import { fetchResolvedMenuTags } from '../menuTagsRequest';
import type { MenuUsuarioItem } from './rutasTipos';
import { leerProp } from '@/app/services/comun/objetoAbierto';

/**
 * Retorna los ítems del menú de usuario desde el endpoint de menu-tags,
 * que aplica la lógica de alcance (SuperAdmin, TenantGlobal, TenantCorporativo, General).
 */
export const getMenuUsuarioRoutes = async (): Promise<MenuUsuarioItem[]> => {
    try {
        const result = await fetchResolvedMenuTags('USER_DROPDOWN');

        if (!result?.success || !Array.isArray(result?.data)) return [];

        const items = result.data
            // `ocultoEnMenu`: vistas de afiliado que se usan desde el Perfil (generadores de enlace), no desde el menú.
            .filter((t: unknown) => leerProp(t, 'estado') !== false && leerProp(t, 'ocultoEnMenu') !== true)
            .map((t: unknown) => {
                const rawPath = String(leerProp(t, 'routePath') || leerProp(t, 'ruta', 'path') || '/');
                return {
                    key: String(leerProp(t, 'codigo') || leerProp(t, 'iud') || ''),
                    label: String(leerProp(t, 'label') || leerProp(t, 'nombreTag') || ''),
                    path: rawPath,
                    sourcePath: rawPath,
                    icon: (leerProp(t, 'iconKey') ?? null) as string | null,
                    order: Number(leerProp(t, 'order') ?? 0),
                };
            });
        return items;
    } catch (error) {
        console.error('[Menu usuario] No fue posible cargar USER_DROPDOWN:', error);
        return [];
    }
};
