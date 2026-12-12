import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { isTenantSuperAdminScopeOption, type HeredaGlobalOption, type TenantCorporativoOption } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/** Id de una fila de herencia: `iud` y, si falta, `_id`. */
const idDeHerencia = (h: unknown): string => String(leerProp(h, 'iud') || leerProp(h, '_id') || '').trim();

/** Id del tenant global de una fila de herencia (documento poblado o id suelto). */
const tenantGlobalDeHerencia = (h: unknown): string => {
    const tenantGlobal = leerProp(h, 'tenantGlobal');
    return String((typeof tenantGlobal === 'object' ? leerProp(tenantGlobal, '_id') : undefined) || tenantGlobal || '').trim();
};

/** Cuántos elementos trae el arreglo `clave` de una fila (0 si no es un arreglo). */
const contarDe = (fila: unknown, clave: string): number => comoLista(leerProp(fila, clave)).length;

/** Nombre del rol del tenant referenciado: `rolesMabs.rol` o el primer elemento si `rolesMabs` es una lista. */
const rolDeRolesMabs = (referencia: unknown): unknown => leerProp(referencia, 'rolesMabs', 'rol') || leerProp(comoLista(leerProp(referencia, 'rolesMabs'))[0], 'rol');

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
                const herenciasDelTG: unknown[] = [
                    ...herenciasUsuario,
                    ...(herenciasExistentesPorTG[tg] || []),
                ];
                const herenciaDirecta = herenciasDelTG.filter((h) => {
                    const hTg = tenantGlobalDeHerencia(h);
                    const tieneVistas = contarDe(h, 'vistas') > 0;
                    const tieneAcciones = contarDe(h, 'acciones') > 0;
                    const esDirecta = !String(leerProp(h, 'heredaGlobal', '_id') || leerProp(h, 'heredaGlobal') || '').trim();
                    return hTg === tg && tieneVistas && tieneAcciones && esDirecta;
                });
                if (herenciaDirecta.length > 0) {
                    const reglasParaTg: HeredaGlobalOption[] = [];
                    const seenReglas = new Set<string>();
                    const tgInfoRegla = tenantGlobales.find((t) => String(t?.id || '').trim() === tg);
                    const tgRolNombre = tgInfoRegla ? String(tgInfoRegla.label).split('|')[0].trim().toUpperCase() : '';
                    Object.entries(ruleCatalog).forEach(([reglaId, rule]) => {
                        const nvlRoles = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'));
                        const coincide = nvlRoles.some((x) => {
                            const xId = String(leerProp(x, '_id') || x || '').trim();
                            const xRol = String(rolDeRolesMabs(x) || '').trim().toUpperCase();
                            return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                        });
                        if (!coincide || seenReglas.has(reglaId))
                            return;
                        seenReglas.add(reglaId);
                        const vCount = contarDe(rule, 'recurso');
                        const aCount = contarDe(rule, 'accionesUsu');
                        const tenantRef = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'))[0];
                        const rolNombre = String(rolDeRolesMabs(tenantRef) ||
                            leerProp(rule, 'nombre') || leerProp(rule, 'name') || leerProp(rule, 'titulo') || '').trim();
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
                    herenciaDirecta.forEach((h) => {
                        const hId = idDeHerencia(h);
                        if (!hId || seen.has(hId))
                            return;
                        seen.add(hId);
                        const vCount = contarDe(h, 'vistas');
                        const aCount = contarDe(h, 'acciones');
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
                Object.entries(ruleCatalog).forEach(([reglaId, rule]) => {
                    const nvlRoles = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'));
                    const coincide = nvlRoles.some((x) => {
                        const xId = String(leerProp(x, '_id') || x || '').trim();
                        const xRol = String(rolDeRolesMabs(x) || '').trim().toUpperCase();
                        // Coincide si el ID del TG coincide, O si el rol del TG coincide
                        return xId === tg || (tgRolNombre && xRol === tgRolNombre);
                    });
                    if (coincide && !seenReglas.has(reglaId)) {
                        seenReglas.add(reglaId);
                        const vCount = contarDe(rule, 'recurso');
                        const aCount = contarDe(rule, 'accionesUsu');
                        // El modelo reglas no tiene campo nombre - se deriva del rolesMabs.rol del primer tenantGlobal asignado
                        const tenantRef = comoLista(leerProp(rule, 'generacionGlovallNvlRoles'))[0];
                        const rolNombre = String(rolDeRolesMabs(tenantRef) ||
                            leerProp(rule, 'nombre') || leerProp(rule, 'name') || leerProp(rule, 'titulo') || '').trim();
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
            herenciasUsuario.forEach((h) => {
                const tgH = tenantGlobalDeHerencia(h);
                if (tgH === tg) {
                    // Herencia directa (sin heredaGlobal): usar su propio _id
                    const hId = idDeHerencia(h);
                    if (hId)
                        ids.add(hId);
                }
            });
            const byTg = herenciasUsuario
                .filter((h) => ids.has(idDeHerencia(h)))
                .map((h) => {
                const hId = idDeHerencia(h);
                const vCount = contarDe(h, 'vistas');
                const aCount = contarDe(h, 'acciones');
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
                .map((h) => {
                const hId = idDeHerencia(h);
                const hTg = tenantGlobalDeHerencia(h);
                const uId = String(leerProp(h, 'usuarioId', '_id') || leerProp(h, 'usuarioId') || '').trim();
                if (!hId || hTg !== tg || !usuariosSel.has(uId) || seen.has(hId))
                    return null;
                seen.add(hId);
                const usuario = String(leerProp(h, 'usuarioId', 'nombre') || leerProp(h, 'usuarioId', 'name') || leerProp(h, 'usuarioId', 'correo') || leerProp(h, 'usuarioId', 'email') || uId).trim();
                const vCount = contarDe(h, 'vistas');
                const aCount = contarDe(h, 'acciones');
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
            herenciasUsuario.forEach((h) => {
                const hTg = tenantGlobalDeHerencia(h);
                if (hTg !== tgId)
                    return;
                // herenciaGlobal records del TG no tienen heredaGlobal - usar su propio _id
                const hId = idDeHerencia(h);
                if (!hId || seen.has(hId))
                    return;
                seen.add(hId);
                const vCount = contarDe(h, 'vistas');
                const aCount = contarDe(h, 'acciones');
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
            const h = herenciasUsuario.find((h) => String(leerProp(h, 'heredaGlobal', '_id') || leerProp(h, 'heredaGlobal') || '').trim() === heredaId);
            if (!h)
                return null;
            const tenantCorporativo = leerProp(h, 'tenantCorporativo');
            const tc = String((typeof tenantCorporativo === 'object' ? leerProp(tenantCorporativo, '_id') : undefined) || tenantCorporativo || '').trim();
            const tcNombre = String(leerProp(tenantCorporativo, 'razon_social') || leerProp(tenantCorporativo, 'titulo') || '').trim();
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
            herenciasUsuario.forEach((h) => {
                const tg = tenantGlobalDeHerencia(h);
                const tenantCorporativo = leerProp(h, 'tenantCorporativo');
                const tc = String((typeof tenantCorporativo === 'object' ? leerProp(tenantCorporativo, '_id') : undefined) || tenantCorporativo || '').trim();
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
