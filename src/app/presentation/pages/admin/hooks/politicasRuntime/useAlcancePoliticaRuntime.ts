import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { fetchPoliticasRuntimeOpciones, type PoliticaRuntime, type PoliticaRuntimeOpciones } from '@/app/services/politicasRuntimeService';
import { scopeEntityId, idsFromMetadata, idsFromChecked, idsCheckedExistentes, checkedFromIds } from '../politicasRuntimePanelTipos';

type Opciones = {
  opcionesRuntime: PoliticaRuntimeOpciones | null;
  setOpcionesRuntime: (opciones: PoliticaRuntimeOpciones) => void;
};

/**
 * Alcance de una política (tenant SuperAdmin, global, corporativo y usuarios): selección aplicada,
 * borrador del diálogo de parametrización y filtrado de opciones según la jerarquía marcada.
 */
export function useAlcancePoliticaRuntime({ opcionesRuntime, setOpcionesRuntime }: Opciones) {
  const [scopeSaIds, setScopeSaIds] = useState<string[]>([]);

  const [scopeTgIds, setScopeTgIds] = useState<string[]>([]);

  const [scopeTcIds, setScopeTcIds] = useState<string[]>([]);

  const [scopeUsuarioIds, setScopeUsuarioIds] = useState<string[]>([]);

  const [scopeParamOpen, setScopeParamOpen] = useState(false);

  const [scopeRefreshing, setScopeRefreshing] = useState(false);

  const [scopeDraftSa, setScopeDraftSa] = useState<Record<string, boolean>>({});

  const [scopeDraftTg, setScopeDraftTg] = useState<Record<string, boolean>>({});

  const [scopeDraftTc, setScopeDraftTc] = useState<Record<string, boolean>>({});

  const [scopeDraftUsuarios, setScopeDraftUsuarios] = useState<Record<string, boolean>>({});

  const tenantsScope = useMemo(
    () => opcionesRuntime?.tenantsScope ?? { tenantSuperAdmins: [], tenantGlobales: [], tenantCorporativos: [] },
    [opcionesRuntime?.tenantsScope],
  );

  const tenantGlobalesFiltradosDraft = useMemo(() => {
    const saSelected = idsFromChecked(scopeDraftSa);
    const all = tenantsScope.tenantGlobales;
    if (!saSelected.length) return all;
    return all.filter(
      (t) => !t.tenantSuperAdminId || saSelected.includes(t.tenantSuperAdminId),
    );
  }, [tenantsScope.tenantGlobales, scopeDraftSa]);

  const tenantCorporativosFiltradosDraft = useMemo(() => {
    const tgSelected = idsFromChecked(scopeDraftTg);
    const all = tenantsScope.tenantCorporativos;
    if (!tgSelected.length) return all;
    return all.filter(
      (t) => !t.tenantGlobalId || tgSelected.includes(t.tenantGlobalId),
    );
  }, [tenantsScope.tenantCorporativos, scopeDraftTg]);

  const usuariosOpciones = useMemo(
    () => opcionesRuntime?.usuarios ?? [],
    [opcionesRuntime?.usuarios],
  );

  const usuariosFiltradosScopeDraft = useMemo(() => {
    const saSet = new Set(idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins));
    const tgSet = new Set(idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales));
    const tcSet = new Set(idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos));
    const tgIdsRamaSa = new Set(
      tenantsScope.tenantGlobales
        .filter((t) => !saSet.size || (t.tenantSuperAdminId && saSet.has(String(t.tenantSuperAdminId))))
        .map((t) => String(t.id)),
    );
    const tcIdsRamaSa = new Set(
      tenantsScope.tenantCorporativos
        .filter((t) => !saSet.size || (t.tenantGlobalId && tgIdsRamaSa.has(String(t.tenantGlobalId))))
        .map((t) => String(t.id)),
    );
    const tcIdsRamaTg = new Set(
      tenantsScope.tenantCorporativos
        .filter((t) => !tgSet.size || (t.tenantGlobalId && tgSet.has(String(t.tenantGlobalId))))
        .map((t) => String(t.id)),
    );

    return usuariosOpciones.filter((u) => {
      const uSa = u.tenantSuperAdminId ? String(u.tenantSuperAdminId) : '';
      const uTg = u.tenantGlobalId ? String(u.tenantGlobalId) : '';
      const uTc = u.tenantCorporativoId ? String(u.tenantCorporativoId) : '';

      if (tcSet.size) {
        return Boolean(uTc && tcSet.has(uTc));
      }
      if (tgSet.size) {
        if (uTg && tgSet.has(uTg)) return true;
        if (uTc && tcIdsRamaTg.has(uTc)) return true;
        return false;
      }
      if (saSet.size) {
        if (uSa && saSet.has(uSa)) return true;
        if (uTg && tgIdsRamaSa.has(uTg)) return true;
        if (uTc && tcIdsRamaSa.has(uTc)) return true;
        return false;
      }
      return true;
    });
  }, [usuariosOpciones, scopeDraftSa, scopeDraftTg, scopeDraftTc, tenantsScope.tenantSuperAdmins, tenantsScope.tenantGlobales, tenantsScope.tenantCorporativos]);

  useEffect(() => {
    if (!scopeParamOpen) return;
    const seleccion = {
      tenantSuperAdminIds: idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins),
      tenantGlobalIds: idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales),
      tenantCorporativoIds: idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos),
    };
    console.info('[PoliticasRuntime][Alcance] Resultado del filtro de usuarios', {
      seleccion,
      usuariosRecibidos: usuariosOpciones.length,
      usuariosVisibles: usuariosFiltradosScopeDraft.length,
      asociacionesRecibidas: usuariosOpciones.map((u) => ({
        id: u.id,
        tenantSuperAdminId: u.tenantSuperAdminId ?? null,
        tenantGlobalId: u.tenantGlobalId ?? null,
        tenantCorporativoId: u.tenantCorporativoId ?? null,
      })),
      motivoSinResultados: usuariosOpciones.length === 0
        ? 'El backend devolvio usuarios=[]'
        : usuariosFiltradosScopeDraft.length === 0
          ? 'Los usuarios recibidos no coinciden con los IDs tenant seleccionados'
          : null,
    });
  }, [scopeParamOpen, scopeDraftSa, scopeDraftTg, scopeDraftTc, usuariosOpciones, usuariosFiltradosScopeDraft, tenantsScope.tenantSuperAdmins, tenantsScope.tenantGlobales, tenantsScope.tenantCorporativos]);

  const scopeResumenSa = useMemo(
    () => scopeSaIds.map((id) => tenantsScope.tenantSuperAdmins.find((t) => t.id === id)?.label || id),
    [scopeSaIds, tenantsScope.tenantSuperAdmins],
  );

  const scopeResumenTg = useMemo(
    () => scopeTgIds.map((id) => tenantsScope.tenantGlobales.find((t) => t.id === id)?.label || id),
    [scopeTgIds, tenantsScope.tenantGlobales],
  );

  const scopeResumenTc = useMemo(
    () => scopeTcIds.map((id) => tenantsScope.tenantCorporativos.find((t) => t.id === id)?.label || id),
    [scopeTcIds, tenantsScope.tenantCorporativos],
  );

  const scopeResumenUsuarios = useMemo(
    () => scopeUsuarioIds.map((id) => usuariosOpciones.find((u) => u.id === id)?.label || id),
    [scopeUsuarioIds, usuariosOpciones],
  );

  const aplicarScopeDesdePolitica = (politica: PoliticaRuntime | null | undefined): void => {
    const scope = (politica?.scope ?? {}) as Record<string, unknown>;
    const meta = (politica?.condiciones?.metadata ?? {}) as Record<string, unknown>;
    const sa = idsFromMetadata(meta, 'tenantSuperAdminIds');
    const tg = idsFromMetadata(meta, 'tenantGlobalIds');
    const tc = idsFromMetadata(meta, 'tenantCorporativoIds');
    const usuarios = idsFromMetadata(meta, 'usuarioIds');
    const usuarioScope = scopeEntityId(scope, 'usuarioId');
    setScopeSaIds(sa.length ? sa : [scopeEntityId(scope, 'tenantSuperAdmin')].filter(Boolean));
    setScopeTgIds(tg.length ? tg : [scopeEntityId(scope, 'tenantGlobal')].filter(Boolean));
    setScopeTcIds(tc.length ? tc : [scopeEntityId(scope, 'tenantCorporativo')].filter(Boolean));
    setScopeUsuarioIds(
      usuarios.length ? usuarios : (usuarioScope ? [usuarioScope] : []),
    );
  };

  const refrescarOpcionesScope = async (): Promise<void> => {
    setScopeRefreshing(true);
    try {
      const opciones = await fetchPoliticasRuntimeOpciones();
      setOpcionesRuntime(opciones);
      console.info('[PoliticasRuntime][Alcance] Opciones actualizadas', {
        tenantSuperAdmins: opciones.tenantsScope?.tenantSuperAdmins.length ?? 0,
        tenantGlobales: opciones.tenantsScope?.tenantGlobales.length ?? 0,
        tenantCorporativos: opciones.tenantsScope?.tenantCorporativos.length ?? 0,
        usuarios: opciones.usuarios.length,
        usuariosSinAsociacion: opciones.usuarios.filter((u) => (
          !u.tenantSuperAdminId && !u.tenantGlobalId && !u.tenantCorporativoId
        )).map((u) => u.id),
      });
      // El número es la lista de usuarios disponibles para elegir, no los seleccionados en el alcance.
      toast.success(`Lista actualizada: ${opciones.usuarios.length} usuarios disponibles para elegir`);
    } catch (e: unknown) {
      console.error('[PoliticasRuntime][Alcance] Error al actualizar opciones', e);
      toast.error(e instanceof Error ? e.message : 'No se pudieron actualizar los usuarios del alcance');
    } finally {
      setScopeRefreshing(false);
    }
  };

  const abrirScopeParam = async (): Promise<void> => {
    setScopeDraftSa(checkedFromIds(scopeSaIds));
    setScopeDraftTg(checkedFromIds(scopeTgIds));
    setScopeDraftTc(checkedFromIds(scopeTcIds));
    setScopeDraftUsuarios(checkedFromIds(scopeUsuarioIds));
    setScopeParamOpen(true);
    await refrescarOpcionesScope();
  };

  const toggleScopeDraft = (
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
    id: string,
    checked: boolean,
  ): void => {
    setter((prev) => ({ ...prev, [id]: checked }));
  };

  const marcarTodosScopeDraft = (
    ids: string[],
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
  ): void => {
    setter(checkedFromIds(ids));
  };

  const limpiarScopeDraft = (
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
  ): void => {
    setter({});
  };

  const aplicarScopeParam = (): void => {
    const nextSa = idsCheckedExistentes(scopeDraftSa, tenantsScope.tenantSuperAdmins);
    const nextTg = idsCheckedExistentes(scopeDraftTg, tenantsScope.tenantGlobales);
    const nextTc = idsCheckedExistentes(scopeDraftTc, tenantsScope.tenantCorporativos);
    const usuariosValidos = new Set(usuariosFiltradosScopeDraft.map((u) => u.id));
    const nextUsuarios = idsFromChecked(scopeDraftUsuarios).filter((id) => usuariosValidos.has(id));
    setScopeSaIds(nextSa);
    setScopeTgIds(nextTg);
    setScopeTcIds(nextTc);
    setScopeUsuarioIds(nextUsuarios);
    setScopeParamOpen(false);
  };

  return {
    tenantsScope,
    tenantGlobalesFiltradosDraft,
    tenantCorporativosFiltradosDraft,
    usuariosFiltradosScopeDraft,
    scopeResumenSa,
    scopeResumenTg,
    scopeResumenTc,
    scopeResumenUsuarios,
    aplicarScopeDesdePolitica,
    refrescarOpcionesScope,
    abrirScopeParam,
    toggleScopeDraft,
    marcarTodosScopeDraft,
    limpiarScopeDraft,
    aplicarScopeParam,
    scopeSaIds,
    setScopeSaIds,
    scopeTgIds,
    setScopeTgIds,
    scopeTcIds,
    setScopeTcIds,
    scopeUsuarioIds,
    setScopeUsuarioIds,
    scopeParamOpen,
    setScopeParamOpen,
    scopeRefreshing,
    scopeDraftSa,
    setScopeDraftSa,
    scopeDraftTg,
    setScopeDraftTg,
    scopeDraftTc,
    setScopeDraftTc,
    scopeDraftUsuarios,
    setScopeDraftUsuarios,
  };
}
