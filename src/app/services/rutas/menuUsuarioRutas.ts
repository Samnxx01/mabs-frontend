/** Ítems del menú desplegable de usuario según menu-tags. */
import { fetchResolvedMenuTags } from '../menuTagsRequest';
import type { MenuUsuarioItem } from './rutasTipos';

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
            .filter((t: any) => t?.estado !== false && t?.ocultoEnMenu !== true)
            .map((t: any) => {
                const rawPath = String(t.routePath || t.ruta?.path || '/');
                return {
                    key: String(t.codigo || t.iud || ''),
                    label: String(t.label || t.nombreTag || ''),
                    path: rawPath,
                    sourcePath: rawPath,
                    icon: t.iconKey ?? null,
                    order: Number(t.order ?? 0),
                };
            });
        return items;
    } catch (error) {
        console.error('[Menu usuario] No fue posible cargar USER_DROPDOWN:', error);
        return [];
    }
};
