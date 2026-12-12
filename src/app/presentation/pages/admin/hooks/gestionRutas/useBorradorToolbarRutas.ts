import { useMemo } from 'react';
import { type GestionRutasToolbarDraft, type GestionRutasToolbarMode } from '@/app/presentation/pages/admin/components/GestionRutasToolbarParametrizacion';
import { GESTION_RUTAS_TOOLBAR_ACTION_IDS } from '@/app/presentation/actions';
import { type ActionId } from '@/app/presentation/actions';
import { GestionRutasToolbarPolicy } from '../gestionRutasTipos';

type Opciones = {
  toolbarPolicy: GestionRutasToolbarPolicy | null;
  toolbarDraft: GestionRutasToolbarDraft | null;
  routesActorTipo: string;
};

/** Botones visibles de la barra y de las filas según la política del backend o el borrador local. */
export function useBorradorToolbarRutas({ toolbarPolicy, toolbarDraft, routesActorTipo }: Opciones) {
  const toolbarPresetOptions = useMemo(() => [
    {
      mode: 'all' as const,
      label: 'Todos los botones',
      ids: undefined,
    },
    {
      mode: 'consulta' as const,
      label: 'Solo consulta',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.USUARIOS,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.VER_ARBOL,
      ],
    },
    {
      mode: 'parametrizacion' as const,
      label: 'Solo parametrización',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.PARAM_TIPOS,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.PARAM_ACCESOS,
      ],
    },
    {
      mode: 'crear' as const,
      label: 'Solo crear nodos',
      ids: [
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVA_SUITE,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_MODULO,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_FORMULARIO,
        GESTION_RUTAS_TOOLBAR_ACTION_IDS.NUEVO_SUBFORMULARIO,
      ],
    },
  ], []);

  const rowActionIdsPolitica = toolbarPolicy?.rowActionIds;
  const formRowActionIds = useMemo((): ActionId[] => {
    const ids = Array.isArray(rowActionIdsPolitica) ? rowActionIdsPolitica : [];
    return ids.map((id) => String(id || '').trim()).filter(Boolean) as ActionId[];
  }, [rowActionIdsPolitica]);

  const canNavigateList = toolbarPolicy == null || toolbarPolicy.canList !== false;

  const tenantToolbarDraft = useMemo((): GestionRutasToolbarDraft => {
    // Texto tal como llega: el backend puede enviar 'sin-acceso', que no es un modo de la barra.
    const mode = String(toolbarPolicy?.mode || '').trim();
    const policyIds = Array.isArray(toolbarPolicy?.actionIds)
      ? toolbarPolicy.actionIds.map((id) => String(id || '').trim()).filter(Boolean) as ActionId[]
      : [];

    if (mode === 'sin-acceso') {
      // Sin acciones concedidas no se puede dejar la lista vacía (la barra mostraría todo): queda solo Refrescar.
      return {
        mode: 'consulta',
        actionIds: policyIds.length > 0 ? policyIds : [GESTION_RUTAS_TOOLBAR_ACTION_IDS.REFRESCAR],
      };
    }

    if (['all', 'consulta', 'parametrizacion', 'crear'].includes(mode)) {
      return {
        mode: mode as GestionRutasToolbarMode,
        actionIds: policyIds.length > 0 ? policyIds : toolbarPresetOptions.find((item) => item.mode === mode)?.ids,
      };
    }

    const actor = String(routesActorTipo || '').trim().toUpperCase();
    const fallbackMode: GestionRutasToolbarMode = actor === 'SUPERADMIN'
      ? 'all'
      : (actor === 'GLOBAL' && toolbarPolicy?.canCreate)
        ? 'crear'
        : (actor === 'GLOBAL' && toolbarPolicy?.canManage)
          ? 'parametrizacion'
          : 'consulta';

    return {
      mode: fallbackMode,
      actionIds: toolbarPresetOptions.find((item) => item.mode === fallbackMode)?.ids,
    };
  }, [routesActorTipo, toolbarPolicy, toolbarPresetOptions]);

  const effectiveToolbarDraft = toolbarDraft ?? tenantToolbarDraft;
  const toolbarParametrizedIds = effectiveToolbarDraft.actionIds;

  return {
    toolbarPresetOptions,
    formRowActionIds,
    canNavigateList,
    tenantToolbarDraft,
    effectiveToolbarDraft,
    toolbarParametrizedIds,
  };
}
