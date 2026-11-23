import { normalizarGobernanzaMenuPath } from '@/app/services/gobernanza/support/gobernanzaActionIds';
import type { GobernanzaModuloMenuAccion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
/** Solo selecciona acciones publicadas; varios botones pueden compartir la misma pantalla. */
export function resolverSeleccionAccionGobernanza({ acciones, endpointIds, queryActionId, preferredActionId, menuPath, defaultActionIds = [], }: {
    acciones: GobernanzaModuloMenuAccion[];
    endpointIds: string[];
    queryActionId?: string | null;
    preferredActionId?: string | null;
    menuPath?: string | null;
    defaultActionIds?: Array<string | null | undefined>;
}): string {
    const publicados = new Set(endpointIds);
    const resolve = (value?: string | null): string => {
        const id = String(value || '').trim();
        if (!id)
            return '';
        if (publicados.has(id))
            return id;
        return acciones.find((accion) => accion.endpointId === id && publicados.has(accion.id))?.id || '';
    };
    const explicita = resolve(queryActionId) || resolve(preferredActionId);
    if (explicita)
        return explicita;
    const path = normalizarGobernanzaMenuPath(menuPath).toLowerCase();
    const porRuta = path ? acciones.filter((accion) => normalizarGobernanzaMenuPath(accion.menuPath).toLowerCase() === path && publicados.has(accion.id)) : [];
    // Una ruta compartida no debe desplazar la acción por defecto configurada.
    if (porRuta.length === 1)
        return porRuta[0].id;
    for (const candidate of defaultActionIds) {
        const id = resolve(candidate);
        if (id)
            return id;
    }
    return porRuta[0]?.id || endpointIds[0] || '';
}
