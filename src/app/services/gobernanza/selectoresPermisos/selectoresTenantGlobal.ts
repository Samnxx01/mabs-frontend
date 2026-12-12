import { leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';
import {
    idsPermisoRefsCoinciden,
    isTenantSuperAdminScopeOption,
    normalizePermisoRefId,
    type SaJerarquiaMeta,
    type TenantGlobal,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { filtrarIndiceSaSubarbol, type SaJerarquiaCounterIndice } from '@/app/services/gobernanza/support/saJerarquiaCounterFilter';
import { formatSaJerarquiaOptionLabel } from '@/app/services/gobernanza/support/saJerarquiaLabels';
import {
    expandTenantGlobalDescendants,
    filtrarTenantGlobalesAlcanceJwtReglasGlobales,
    filtrarTenantGlobalesPorJerarquiaSuperAdmin,
    filtrarTenantGlobalesPorSaElegido,
    tenantGlobalOptionsFromJerarquiaUsuarios,
} from '@/app/services/gobernanza/support/tenantGlobalJerarquiaHelpers';
import { isOpaqueDocumentId } from '@/app/utils/entityPublicId';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Tenant globales y SuperAdmins visibles según actor, endpoint y jerarquía.
 */
export function crearSelectoresTenantGlobal(
    getContext: () => Pick<ContextoSelectoresPermisos, 'tenantGlobalActor' | 'getFieldValue' | 'tenantGlobales' | 'resolveSaIdsEquivalentes' | 'endpointModal' | 'useModuloInlineFlow' | 'inlineModuloMenu' | 'preferredActionId' | 'initialEndpointId' | 'tenantSuperAdminsJerarquiaCounters' | 'saFilterByEndpoint' | 'jerarquiaSaCounters' | 'jerarquiaUsuariosRef' | 'tenantGlobalSelects' | 'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS' | 'ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN' | 'ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA' | 'herenciasUsuario' | 'tenantGlobalesOpcionesDesdeReglasPorSa' | 'saJerarquiaConCorporativo'>,
) {
    const resolveEffectiveSaParaComboTg = (...args: Parameters<((endpointId: string) => string)>) => {
        const { tenantGlobalActor, getFieldValue, tenantGlobales } = getContext();
        const ejecutar = (endpointId: string): string => {
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const raw = String(getFieldValue(endpointId, 'tenantGlobal') || '').trim();
            if (raw && isTenantSuperAdminScopeOption(raw)) {
                const picked = raw.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                if (picked)
                    return picked;
            }
            if (raw && isOpaqueDocumentId(raw)) {
                const row = tenantGlobales.find((t) => String(t.id || '').trim() === raw);
                const sa = String(row?.tenantSuperAdmin || '').trim();
                if (sa)
                    return sa;
            }
            return jwtSa;
        };
        return ejecutar(...args);
    };
    const filtrarSaMetasPorSubarbolJerarquia = (...args: Parameters<((metas: SaJerarquiaMeta[], indice: SaJerarquiaCounterIndice[], anclaSaId: string, opts?: {
        incluirAncestros?: boolean;
        incluirDescendientes?: boolean;
    }) => SaJerarquiaMeta[])>) => {
        const { resolveSaIdsEquivalentes } = getContext();
        const ejecutar = (metas: SaJerarquiaMeta[], indice: SaJerarquiaCounterIndice[], anclaSaId: string, opts: {
            incluirAncestros?: boolean;
            incluirDescendientes?: boolean;
        } = {}): SaJerarquiaMeta[] => {
            if (!metas.length)
                return [];
            const ancla = String(anclaSaId || '').trim();
            if (!indice.length || !ancla)
                return metas;
            const anclaEnIndice = indice.some((row) => String(row.tenantSuperAdminId || '').trim() === ancla ||
                idsPermisoRefsCoinciden(row.tenantSuperAdminId, ancla));
            if (!anclaEnIndice)
                return metas;
            const allowedRows = filtrarIndiceSaSubarbol(indice, {
                anclaSaId: ancla,
                incluirAncestros: opts.incluirAncestros ?? true,
                incluirDescendientes: opts.incluirDescendientes ?? true,
            });
            const codigosPermitidos = new Set(allowedRows.map((r) => String(r.codigoJerarquia || '').trim()).filter(Boolean));
            const idsPermitidos = new Set<string>();
            allowedRows.forEach((row) => {
                const id = String(row.tenantSuperAdminId || '').trim();
                if (!id)
                    return;
                idsPermitidos.add(id);
                resolveSaIdsEquivalentes(id).forEach((v) => idsPermitidos.add(v));
            });
            const matched = metas.filter((m) => {
                const mid = String(m?.id || '').trim();
                if (!mid)
                    return false;
                if (idsPermitidos.has(mid))
                    return true;
                for (const pid of idsPermitidos) {
                    if (idsPermisoRefsCoinciden(pid, mid))
                        return true;
                }
                const cod = String(m?.codigoJerarquia || '').trim();
                return Boolean(cod && codigosPermitidos.has(cod));
            });
            return matched.length ? matched : metas;
        };
        return ejecutar(...args);
    };
    const resolveActiveReglasEndpointId = (...args: Parameters<(() => string | null)>) => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, preferredActionId, initialEndpointId } = getContext();
        const ejecutar = (): string | null => {
            const fromModal = String(endpointModal?.id || '').trim();
            if (fromModal)
                return fromModal;
            if (useModuloInlineFlow) {
                return (String(inlineModuloMenu.activeEndpoint?.id || preferredActionId || initialEndpointId || '').trim() ||
                    null);
            }
            return null;
        };
        return ejecutar(...args);
    };
    const resolveSaJerarquiaMetasVisibles = (...args: Parameters<((endpointId: string) => SaJerarquiaMeta[])>) => {
        const { tenantSuperAdminsJerarquiaCounters, saFilterByEndpoint, tenantGlobalActor, jerarquiaSaCounters } = getContext();
        const ejecutar = (endpointId: string): SaJerarquiaMeta[] => {
            const metas = tenantSuperAdminsJerarquiaCounters;
            if (!metas.length)
                return [];
            const anclaSa = endpointId === 'tenant-actualizar-global-reglas'
                ? String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim()
                : resolveEffectiveSaParaComboTg(endpointId);
            if (!jerarquiaSaCounters.length || !anclaSa) {
                return metas;
            }
            // Solo hacia abajo: el SA ve su propio tenant y sus descendientes, nunca a sus ascendientes (el padre).
            return filtrarSaMetasPorSubarbolJerarquia(metas, jerarquiaSaCounters, anclaSa, {
                incluirAncestros: false,
                incluirDescendientes: true,
            });
        };
        return ejecutar(...args);
    };
    const resolveUniversoTenantGlobalesState = (...args: Parameters<(() => TenantGlobal[])>) => {
        const { tenantGlobales, jerarquiaUsuariosRef, tenantGlobalSelects } = getContext();
        const ejecutar = (): TenantGlobal[] => {
            const byId = new Map<string, TenantGlobal>();
            const mergeRows = (rows: TenantGlobal[]) => {
                rows.forEach((t) => {
                    const id = String(t.id || '').trim();
                    if (!id)
                        return;
                    const prev = byId.get(id);
                    byId.set(id, prev
                        ? {
                            ...prev,
                            ...t,
                            label: (prev.label && prev.label.length > (t.label || '').length ? prev.label : t.label) || prev.label || id,
                            tenantSuperAdmin: prev.tenantSuperAdmin || t.tenantSuperAdmin,
                            tenantGlobalAdmin: prev.tenantGlobalAdmin || t.tenantGlobalAdmin,
                        }
                        : t);
                });
            };
            mergeRows(tenantGlobales);
            mergeRows(tenantGlobalOptionsFromJerarquiaUsuarios(jerarquiaUsuariosRef.current).map((row) => ({
                id: row.id,
                label: row.label,
                corporativo: row.corporativo,
                tenantSuperAdmin: row.tenantSuperAdmin,
                tenantGlobalAdmin: row.tenantGlobalAdmin,
            })));
            (tenantGlobalSelects.tenantGlobalRef || []).forEach((o) => {
                const id = String(o.id || '').trim();
                if (!id)
                    return;
                mergeRows([{ id, label: String(o.label || id) }]);
            });
            return Array.from(byId.values());
        };
        return ejecutar(...args);
    };
    const getTenantGlobalOptions = (...args: Parameters<((endpointId: string) => TenantGlobal[])>) => {
        const { tenantGlobalActor, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, tenantGlobales, ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN, ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA, tenantGlobalSelects, herenciasUsuario } = getContext();
        const ejecutar = (endpointId: string): TenantGlobal[] => {
            const actorTenantGlobal = String(tenantGlobalActor.tenantGlobalId || '').trim();
            const actorTenantSuper = String(tenantGlobalActor.tenantSuperAdminId || '').trim();
            const actorTenantCorporativo = String(tenantGlobalActor.tenantCorporativoId || '').trim();
            const isHerenciaEndpoint = endpointId === 'perm-admin-tenant-global' ||
                PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) ||
                endpointId === 'perm-admin-tenant-global-desactivar' ||
                endpointId === 'perm-admin-tenant-global-eliminar' ||
                endpointId === 'perm-listar-herencias';
            const expandByTree = (seedIds: string[]): Set<string> => expandTenantGlobalDescendants(tenantGlobales, seedIds);
            const scopeOptionDios = (): TenantGlobal => ({
                id: `${TENANT_SUPERADMIN_SCOPE_PREFIX}${actorTenantSuper}`,
                label: `tenantSuperAdmin (DIOS) | ${actorTenantSuper}`,
                corporativo: 'SCOPE_DIOS',
                tenantSuperAdmin: actorTenantSuper,
            });
            if (actorTenantSuper &&
                ENDPOINT_IDS_OPCIONES_TG_JERARQUIA_SUPERADMIN.has(endpointId)) {
                const baseLista = filtrarTenantGlobalesPorJerarquiaSuperAdmin(tenantGlobales, resolveEffectiveSaParaComboTg(endpointId), tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters === true);
                /** Permisos heredados / actualizar / desactivar / eliminar: una opción por SA del jerarquía counter (misma herencia que GET). */
                if (ENDPOINT_IDS_SELECT_MULTI_SA_JERARQUIA.has(endpointId) ||
                    endpointId === 'perm-listar-herencias') {
                    const saMetasVisibles = resolveSaJerarquiaMetasVisibles(endpointId);
                    if (saMetasVisibles.length > 0) {
                        const saScopeOptions: TenantGlobal[] = saMetasVisibles
                            .map((s) => {
                            const sid = String(s?.id || '').trim();
                            if (!sid)
                                return null;
                            return {
                                id: `${TENANT_SUPERADMIN_SCOPE_PREFIX}${sid}`,
                                label: formatSaJerarquiaOptionLabel(s),
                                corporativo: 'SCOPE_DIOS',
                                tenantSuperAdmin: sid,
                            };
                        })
                            .filter(Boolean) as TenantGlobal[];
                        const byKey = new Map<string, TenantGlobal>();
                        saScopeOptions.forEach((o) => byKey.set(o.id, o));
                        const mergedSa = Array.from(byKey.values()).sort((a, b) => String(a.tenantSuperAdmin || '').localeCompare(String(b.tenantSuperAdmin || '')));
                        return [...mergedSa, ...baseLista];
                    }
                }
                return [scopeOptionDios(), ...baseLista];
            }
            if (!isHerenciaEndpoint) {
                const esReglasGlobales = endpointId === 'tenant-crear-global-reglas' ||
                    endpointId === 'tenant-actualizar-global-reglas' ||
                    endpointId === 'tenant-desactivar-global-reglas' ||
                    endpointId === 'tenant-eliminar-global-reglas';
                if (esReglasGlobales &&
                    tenantGlobales.length === 0 &&
                    Array.isArray(tenantGlobalSelects.tenantGlobalRef) &&
                    tenantGlobalSelects.tenantGlobalRef.length > 0) {
                    /** Solo refs de selects (jerarquía): son MongoIds de TG; no anteponer opción sintética DIOS. */
                    return tenantGlobalSelects.tenantGlobalRef.map((o) => ({
                        id: o.id,
                        label: o.label,
                    })) as TenantGlobal[];
                }
                /**
                 * Reglas globales: el destino del POST/PUT es siempre un documento tenantGlobal (MongoId).
                 */
                if (esReglasGlobales) {
                    const fuente = resolveUniversoTenantGlobalesState();
                    const refs = (tenantGlobalSelects.tenantGlobalRef || []).map((o) => ({
                        id: o.id,
                        label: o.label,
                    })) as TenantGlobal[];
                    let base = fuente.filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
                    if (!base.length && refs.length) {
                        base = refs.filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
                    }
                    const tenantGlobalIdsCorporativo = actorTenantCorporativo
                        ? [
                            ...new Set(herenciasUsuario
                                .filter((h) => {
                                const tenantCorporativo = leerProp(h, 'tenantCorporativo');
                                return String((typeof tenantCorporativo === 'object' ? leerProp(tenantCorporativo, '_id') : undefined) || tenantCorporativo || '').trim() ===
                                    actorTenantCorporativo;
                            })
                                .map((h) => {
                                const tenantGlobal = leerProp(h, 'tenantGlobal');
                                return String((typeof tenantGlobal === 'object' ? leerProp(tenantGlobal, '_id') : undefined) || tenantGlobal || '').trim();
                            })
                                .filter(Boolean)),
                        ]
                        : undefined;
                    const actorTgJwt = actorTenantGlobal || undefined;
                    return filtrarTenantGlobalesAlcanceJwtReglasGlobales({
                        fuente: base.length ? base : fuente,
                        actorTenantSuperAdminId: actorTenantSuper || undefined,
                        actorTenantGlobalId: actorTgJwt,
                        actorTenantCorporativoId: actorTenantCorporativo || undefined,
                        saJerarquiaTieneCorporativoEnCounters: tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters === true,
                        tenantGlobalIdsCorporativo,
                    }) as TenantGlobal[];
                }
                return (() => {
                    const merged = resolveUniversoTenantGlobalesState();
                    return merged.length ? merged : tenantGlobales;
                })();
            }
            if (actorTenantGlobal) {
                // Para actualizar: TG solo puede gestionar herencias de su propio TG
                if (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
                    const ownTg = tenantGlobales.find((t) => String(t.id || '').trim() === actorTenantGlobal);
                    return ownTg ? [ownTg] : [];
                }
                const allowed = expandByTree([actorTenantGlobal]);
                const visibles = tenantGlobales.filter((t) => allowed.has(String(t.id || '').trim()));
                return visibles.length ? visibles : tenantGlobales;
            }
            if (actorTenantCorporativo) {
                if (actorTenantGlobal) {
                    const visibles = tenantGlobales.filter((t) => String(t.id || '').trim() === actorTenantGlobal);
                    if (visibles.length)
                        return visibles;
                }
                const tgFromHerencias = new Set(herenciasUsuario
                    .filter((h) => {
                    const tenantCorporativo = leerProp(h, 'tenantCorporativo');
                    return String((typeof tenantCorporativo === 'object' ? leerProp(tenantCorporativo, '_id') : undefined) || tenantCorporativo || '').trim() === actorTenantCorporativo;
                })
                    .map((h) => {
                    const tenantGlobal = leerProp(h, 'tenantGlobal');
                    return String((typeof tenantGlobal === 'object' ? leerProp(tenantGlobal, '_id') : undefined) || tenantGlobal || '').trim();
                })
                    .filter(Boolean));
                const visibles = tenantGlobales.filter((t) => tgFromHerencias.has(String(t.id || '').trim()));
                return visibles.length ? visibles : tenantGlobales;
            }
            return [];
        };
        return ejecutar(...args);
    };
    const getTenantGlobalesOpcionesPorSaActualizar = (...args: Parameters<((saId: string, catalogOverride?: Record<string, unknown>) => TenantGlobal[])>) => {
        const { tenantGlobalesOpcionesDesdeReglasPorSa, tenantGlobalActor, tenantGlobales, tenantGlobalSelects, saJerarquiaConCorporativo } = getContext();
        const ejecutar = (saId: string, catalogOverride?: Record<string, unknown>): TenantGlobal[] => {
            const sa = String(saId || '').trim();
            if (!sa)
                return [];
            const fromRules = tenantGlobalesOpcionesDesdeReglasPorSa(sa, catalogOverride);
            const baseOpciones = getTenantGlobalOptions('tenant-actualizar-global-reglas').filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const mergeOpciones = (...lists: TenantGlobal[][]): TenantGlobal[] => {
                const byId = new Map<string, TenantGlobal>();
                lists.forEach((rows) => {
                    rows.forEach((t) => {
                        const id = normalizePermisoRefId(t.id);
                        if (!id)
                            return;
                        const prev = byId.get(id);
                        byId.set(id, prev ? { ...prev, ...t, id, label: prev.label || t.label } : { ...t, id });
                    });
                });
                return Array.from(byId.values());
            };
            const saPorTgId = new Map<string, string>();
            tenantGlobales.forEach((t) => {
                const id = normalizePermisoRefId(t.id);
                const tsa = String(t.tenantSuperAdmin || '').trim();
                if (id && tsa)
                    saPorTgId.set(id, tsa);
            });
            (tenantGlobalSelects.tenantGlobalRef || []).forEach((r) => {
                const id = normalizePermisoRefId(r.id);
                const tsa = String(r.meta?.tenantSuperAdmin || '').trim();
                if (id && tsa)
                    saPorTgId.set(id, tsa);
            });
            const enriquecerSa = (rows: TenantGlobal[]) => rows.map((t) => {
                const id = normalizePermisoRefId(t.id);
                if (!id)
                    return t;
                const tsa = saPorTgId.get(id);
                const normalized = { ...t, id };
                if (!tsa || t.tenantSuperAdmin)
                    return normalized;
                return { ...normalized, tenantSuperAdmin: tsa };
            }).filter((t) => Boolean(normalizePermisoRefId(t.id)));
            const universoJwt = enriquecerSa(baseOpciones);
            let filteredJerarquia = filtrarTenantGlobalesPorSaElegido(universoJwt, sa, saJerarquiaConCorporativo) as TenantGlobal[];
            if (!filteredJerarquia.length) {
                filteredJerarquia = filtrarTenantGlobalesPorSaElegido(enriquecerSa(resolveUniversoTenantGlobalesState().filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')))), sa, saJerarquiaConCorporativo) as TenantGlobal[];
            }
            /** Reglas materializadas tienen prioridad (TG real aunque falte tenantSuperAdmin en catálogo). */
            if (fromRules.length) {
                return mergeOpciones(fromRules, sa === jwtSa ? baseOpciones : filteredJerarquia);
            }
            if (sa === jwtSa)
                return baseOpciones;
            return filteredJerarquia;
        };
        return ejecutar(...args);
    };
    return { resolveEffectiveSaParaComboTg, filtrarSaMetasPorSubarbolJerarquia, resolveActiveReglasEndpointId, resolveSaJerarquiaMetasVisibles, resolveUniversoTenantGlobalesState, getTenantGlobalOptions, getTenantGlobalesOpcionesPorSaActualizar };
}
