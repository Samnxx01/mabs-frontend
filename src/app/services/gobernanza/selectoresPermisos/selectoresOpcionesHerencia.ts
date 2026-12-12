import { isTenantSuperAdminScopeOption, type HeredaGlobalOption, type TenantCorporativoOption } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Opciones de herencia global y de tenants corporativos para los formularios de permisos.
 */
export function crearSelectoresOpcionesHerencia(
    getContext: () => Pick<ContextoSelectoresPermisos, 'tenantGlobalActor' | 'tenantGlobales' | 'herenciasUsuario' | 'herenciasExistentesPorTG' | 'ruleCatalog' | 'heredaGlobalOptions' | 'heredaGlobalScopeById' | 'usuariosDestinoSel' | 'tenantCorporativos' | 'getFieldValue'>,
    deps: { actorEsTenantSuperAdmin: () => boolean },
) {
    const { actorEsTenantSuperAdmin } = deps;
    const getTenantGlobalOptionsForPermUsuario = (...args: Parameters<(() => HeredaGlobalOption[])>) => {
        const { tenantGlobalActor, tenantGlobales } = getContext();
        const ejecutar = (): HeredaGlobalOption[] => {
            const actorTg = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!actorTg)
                return [];
            const tg = tenantGlobales.find((t) => String(t?.id || '').trim() === actorTg);
            return [{ id: actorTg, label: tg ? tg.label : `tenantGlobal | ${actorTg}` }];
        };
        return ejecutar(...args);
    };
    const getHeredaOptionsPermitidasPorTenantGlobal = (...args: Parameters<((tenantGlobalId: string) => HeredaGlobalOption[])>) => {
        const { herenciasUsuario, herenciasExistentesPorTG, tenantGlobales, ruleCatalog, heredaGlobalOptions, heredaGlobalScopeById } = getContext();
        const ejecutar = (tenantGlobalId: string): HeredaGlobalOption[] => {
            const tg = String(tenantGlobalId || '').trim();
            if (!tg)
                return [];
            if (actorEsTenantSuperAdmin()) {
                // 1. Buscar herenciaGlobal directa del tenant seleccionado.
                //    Combina herenciasUsuario + herenciasExistentesPorTG[tg] (cargadas dinámicamente al seleccionar TG).
                const herenciasDelTG: any[] = [
                    ...herenciasUsuario,
                    ...(herenciasExistentesPorTG[tg] || []),
                ];
                const herenciaDirecta = herenciasDelTG.filter((h: any) => {
                    const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                    const tieneVistas = Array.isArray(h?.vistas) && h.vistas.length > 0;
                    const tieneAcciones = Array.isArray(h?.acciones) && h.acciones.length > 0;
                    const esDirecta = !String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim();
                    return hTg === tg && tieneVistas && tieneAcciones && esDirecta;
                });
                if (herenciaDirecta.length > 0) {
                    const reglasParaTg: HeredaGlobalOption[] = [];
                    const seenReglas = new Set<string>();
                    const tgInfoRegla = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                    const tgRolNombre = tgInfoRegla ? String(tgInfoRegla.label).split('|')[0].trim().toUpperCase() : '';
                    Object.entries(ruleCatalog).forEach(([reglaId, rule]: [
                        string,
                        any
                    ]) => {
                        const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                        const coincide = nvlRoles.some((x: any) => {
                            const xId = String(x?._id || x || '').trim();
                            const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                            return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                        });
                        if (!coincide || seenReglas.has(reglaId))
                            return;
                        seenReglas.add(reglaId);
                        const vCount = Array.isArray(rule?.recurso) ? rule.recurso.length : 0;
                        const aCount = Array.isArray(rule?.accionesUsu) ? rule.accionesUsu.length : 0;
                        const tenantRef = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles[0] : null;
                        const rolNombre = String(tenantRef?.rolesMabs?.rol ||
                            (Array.isArray(tenantRef?.rolesMabs) ? tenantRef.rolesMabs[0]?.rol : '') ||
                            rule?.nombre || rule?.name || rule?.titulo || '').trim();
                        const label = rolNombre
                            ? `${rolNombre} | Regla TG | Vistas:${vCount} | Acciones:${aCount}`
                            : `Regla TG | Vistas:${vCount} | Acciones:${aCount}`;
                        reglasParaTg.push({ id: reglaId, label });
                    });
                    if (reglasParaTg.length > 0)
                        return reglasParaTg;
                    // El tenant ya tiene herencia parametrizada - mostrar esa (y solo esa)
                    const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                    const tgNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim() : tg.slice(-6);
                    const seen = new Set<string>();
                    const opts: HeredaGlobalOption[] = [];
                    herenciaDirecta.forEach((h: any) => {
                        const hId = String(h?.iud || h?._id || '').trim();
                        if (!hId || seen.has(hId))
                            return;
                        seen.add(hId);
                        const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                        const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                        opts.push({ id: hId, label: `${tgNombre} | Vistas:${vCount} | Acciones:${aCount}` });
                    });
                    return opts;
                }
                // 2. El tenant NO tiene herencia → mostrar reglas parametrizadas sobre su rol.
                //    Coincidencia primaria: rolesMabs.rol del TG. Secundaria: _id del TG en generacionGlovallNvlRoles.
                const tgInfo = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                const tgRolNombre = tgInfo ? String(tgInfo.label).split('|')[0].trim().toUpperCase() : '';
                const reglasParaTg: HeredaGlobalOption[] = [];
                const seenReglas = new Set<string>();
                Object.entries(ruleCatalog).forEach(([reglaId, rule]: [
                    string,
                    any
                ]) => {
                    const nvlRoles = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles : [];
                    const coincide = nvlRoles.some((x: any) => {
                        const xId = String(x?._id || x || '').trim();
                        const xRol = String(x?.rolesMabs?.rol || (Array.isArray(x?.rolesMabs) ? x.rolesMabs[0]?.rol : '') || '').trim().toUpperCase();
                        // Coincide si el ID del TG coincide, O si el rol del TG coincide
                        return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                    });
                    if (coincide && !seenReglas.has(reglaId)) {
                        seenReglas.add(reglaId);
                        const vCount = Array.isArray(rule?.recurso) ? rule.recurso.length : 0;
                        const aCount = Array.isArray(rule?.accionesUsu) ? rule.accionesUsu.length : 0;
                        // El modelo reglas no tiene campo nombre - se deriva del rolesMabs.rol del primer tenantGlobal asignado
                        const tenantRef = Array.isArray(rule?.generacionGlovallNvlRoles) ? rule.generacionGlovallNvlRoles[0] : null;
                        const rolNombre = String(tenantRef?.rolesMabs?.rol ||
                            (Array.isArray(tenantRef?.rolesMabs) ? tenantRef.rolesMabs[0]?.rol : '') ||
                            rule?.nombre || rule?.name || rule?.titulo || '').trim();
                        const label = rolNombre
                            ? `${rolNombre} | Vistas:${vCount} | Acciones:${aCount}`
                            : `Regla | Vistas:${vCount} | Acciones:${aCount}`;
                        reglasParaTg.push({ id: reglaId, label });
                    }
                });
                if (reglasParaTg.length > 0)
                    return reglasParaTg;
                // 3. Sin herencia directa ni reglas para este TG → retornar [] para que el catalogo
                //    caiga al "last resort" y muestre todas las rutasSeguridad disponibles.
                return [];
            }
            // TenantGlobal branch: filtrar por tenantGlobal ID
            const ids = new Set<string>();
            herenciasUsuario.forEach((h: any) => {
                const tgH = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                if (tgH === tg) {
                    // Herencia directa (sin heredaGlobal): usar su propio _id
                    const hId = String(h?.iud || h?._id || '').trim();
                    if (hId)
                        ids.add(hId);
                }
            });
            const byTg = herenciasUsuario
                .filter((h: any) => ids.has(String(h?.iud || h?._id || '').trim()))
                .map((h: any) => {
                const hId = String(h?.iud || h?._id || '').trim();
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                return { id: hId, label: `Herencia TG | Vistas:${vCount} | Acciones:${aCount}` };
            });
            if (byTg.length)
                return byTg;
            return heredaGlobalOptions.filter((opt) => heredaGlobalScopeById[opt.id] === 'tenantGlobal');
        };
        return ejecutar(...args);
    };
    const getHerenciasUsuariosSeleccionadosParaPermUsuario = (...args: Parameters<((tenantGlobalId: string) => HeredaGlobalOption[])>) => {
        const { usuariosDestinoSel, herenciasUsuario, herenciasExistentesPorTG } = getContext();
        const ejecutar = (tenantGlobalId: string): HeredaGlobalOption[] => {
            const tg = String(tenantGlobalId || '').trim();
            if (!tg)
                return [];
            const endpointId = 'perm-usuario-tenant-global';
            const usuariosSel = new Set((usuariosDestinoSel[endpointId] || []).map((id) => String(id).trim()).filter(Boolean));
            if (!usuariosSel.size)
                return [];
            const rows = [
                ...herenciasUsuario,
                ...(herenciasExistentesPorTG[tg] || []),
            ];
            const seen = new Set<string>();
            return rows
                .map((h: any) => {
                const hId = String(h?.iud || h?._id || '').trim();
                const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                const uId = String(h?.usuarioId?._id || h?.usuarioId || '').trim();
                if (!hId || hTg !== tg || !usuariosSel.has(uId) || seen.has(hId))
                    return null;
                seen.add(hId);
                const usuario = String(h?.usuarioId?.nombre || h?.usuarioId?.name || h?.usuarioId?.correo || h?.usuarioId?.email || uId).trim();
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                return {
                    id: hId,
                    label: `${usuario || 'Usuario'} | Vistas:${vCount} | Acciones:${aCount}`,
                };
            })
                .filter(Boolean) as HeredaGlobalOption[];
        };
        return ejecutar(...args);
    };
    const getHerenciaGlobalOpcionesParaTG = (...args: Parameters<(() => HeredaGlobalOption[])>) => {
        const { tenantGlobalActor, herenciasUsuario } = getContext();
        const ejecutar = (): HeredaGlobalOption[] => {
            const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!tgId)
                return [];
            const seen = new Set<string>();
            const opts: HeredaGlobalOption[] = [];
            herenciasUsuario.forEach((h: any) => {
                const hTg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                if (hTg !== tgId)
                    return;
                // herenciaGlobal records del TG no tienen heredaGlobal - usar su propio _id
                const hId = String(h?.iud || h?._id || '').trim();
                if (!hId || seen.has(hId))
                    return;
                seen.add(hId);
                const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                const label = `Herencia TG | Vistas:${vCount} | Acciones:${aCount}`;
                opts.push({ id: hId, label });
            });
            return opts;
        };
        return ejecutar(...args);
    };
    const getCorporativosDelTG = (...args: Parameters<(() => TenantCorporativoOption[])>) => {
        const { tenantGlobalActor, tenantCorporativos } = getContext();
        const ejecutar = (): TenantCorporativoOption[] => {
            const tgId = String(tenantGlobalActor?.tenantGlobalId || '').trim();
            if (!tgId)
                return [];
            return tenantCorporativos.filter((tc) => String(tc.tenantGlobalId || '').trim() === tgId);
        };
        return ejecutar(...args);
    };
    const getCorporativoByHerencia = (...args: Parameters<((heredaId: string) => string | null)>) => {
        const { herenciasUsuario } = getContext();
        const ejecutar = (heredaId: string): string | null => {
            const h = herenciasUsuario.find((h: any) => String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim() === heredaId);
            if (!h)
                return null;
            const tc = String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim();
            const tcNombre = String(h?.tenantCorporativo?.razon_social || h?.tenantCorporativo?.titulo || '').trim();
            return tc ? (tcNombre ? `${tcNombre} | ${tc}` : tc) : null;
        };
        return ejecutar(...args);
    };
    const getTenantCorporativoOptions = (...args: Parameters<((endpointId: string) => TenantCorporativoOption[])>) => {
        const { getFieldValue, tenantCorporativos, herenciasUsuario } = getContext();
        const ejecutar = (endpointId: string): TenantCorporativoOption[] => {
            const tenantGlobalId = getFieldValue(endpointId, 'tenantGlobal').trim();
            if (!tenantGlobalId || isTenantSuperAdminScopeOption(tenantGlobalId))
                return [];
            const unique = new Map<string, TenantCorporativoOption>();
            tenantCorporativos
                .filter((c) => c.tenantGlobalId === tenantGlobalId)
                .forEach((c) => unique.set(c.id, c));
            herenciasUsuario.forEach((h: any) => {
                const tg = String((typeof h?.tenantGlobal === 'object' ? h.tenantGlobal?._id : undefined) || h?.tenantGlobal || '').trim();
                const tc = String((typeof h?.tenantCorporativo === 'object' ? h.tenantCorporativo?._id : undefined) || h?.tenantCorporativo || '').trim();
                if (!tc || tg !== tenantGlobalId || unique.has(tc))
                    return;
                unique.set(tc, { id: tc, tenantGlobalId, label: `${tc}` });
            });
            return Array.from(unique.values());
        };
        return ejecutar(...args);
    };
    return { getTenantGlobalOptionsForPermUsuario, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciasUsuariosSeleccionadosParaPermUsuario, getHerenciaGlobalOpcionesParaTG, getCorporativosDelTG, getCorporativoByHerencia, getTenantCorporativoOptions };
}
