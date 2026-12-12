import {
    alternarVistaSeleccionada,
    construirDetalleHerencia,
} from '@/app/services/gobernanza/herenciaAsociadaDetalleVista';
import { filterDiosJerarquiaTreeByAllowedIds } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { useParametrosGobernanzaCtx } from '../ParametrosGobernanzaCtx';

/** Detalle de la herencia elegida en un formulario y la selección de vistas a retirar; nulo si no hay elegida. */
export function useHerenciaAsociadaDetalle(endpointId: string) {
    const {
        diosRecursosJerarquiaFlat,
        diosRecursosJerarquiaLoading,
        diosRecursosJerarquiaTree,
        herenciaAsociadaDataByEndpoint,
        rutasJerarquia,
        tenantGlobales,
        vistasDesactivarSeleccion,
        setVistasDesactivarSeleccion,
        getFieldValue,
    } = useParametrosGobernanzaCtx();

    const selectedHerenciaId = getFieldValue(endpointId, 'herenciaAsociada').trim();
    if (!selectedHerenciaId) return null;

    const byId = herenciaAsociadaDataByEndpoint[endpointId] || {};
    const row = byId[selectedHerenciaId];
    if (!row) return null;

    const detalle = construirDetalleHerencia(row, rutasJerarquia, tenantGlobales);
    const seleccionadas = vistasDesactivarSeleccion[endpointId] ?? [];
    const idsDetalle = new Set(detalle.vistasDetalle.map((v) => v.id));
    const hayJerarquia = diosRecursosJerarquiaTree.length > 0 || diosRecursosJerarquiaFlat.length > 0;

    const fijarSeleccion = (ids: string[]) =>
        setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpointId]: ids }));

    return {
        ...detalle,
        /** Visualizar permisos ya filtra por tenant/usuario en la tabla: solo se muestra el resumen. */
        esSoloResumen: endpointId === 'perm-listar-herencias',
        puedeSeleccionarVista: endpointId === 'perm-admin-tenant-global-desactivar' || endpointId === 'perm-admin-tenant-global-eliminar',
        esEliminacion: endpointId === 'perm-admin-tenant-global-eliminar',
        seleccionadas,
        seleccionSet: new Set(seleccionadas),
        arbolRecursos: hayJerarquia
            ? {
                tree: filterDiosJerarquiaTreeByAllowedIds(diosRecursosJerarquiaTree, idsDetalle),
                flatFallback: diosRecursosJerarquiaFlat.filter((r) => idsDetalle.has(String(r._id || '').trim())),
                loading: diosRecursosJerarquiaLoading && !diosRecursosJerarquiaTree.length,
            }
            : null,
        fijarSeleccion,
        alternarVista: (vistaId: string) =>
            setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpointId]: alternarVistaSeleccionada(prev[endpointId] ?? [], vistaId) })),
        seleccionarTodas: () => fijarSeleccion(detalle.vistasDetalle.map((v) => v.id)),
        limpiarSeleccion: () => fijarSeleccion([]),
    };
}
