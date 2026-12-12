import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { requiereSelectorUsuariosSa } from '@/app/services/gobernanza/support/diosReglaAlcanceHelpers';
import { formatSaUsuarioParametrizarLabel } from '@/app/services/gobernanza/support/saJerarquiaLabels';
import type { ContextoSelectoresPermisos } from './contextoSelectoresPermisos';

/**
 * Usuarios elegibles según la jerarquía de tenants y validación de la selección de una regla DIOS.
 */
export function crearSelectoresUsuariosJerarquia(
    getContext: () => Pick<ContextoSelectoresPermisos, 'buildDiosReglaSaMetasMap' | 'tenantGlobalActor' | 'getDiosReglaTenantsSel' | 'getDiosReglaUsuariosPorTenantSel'>,
) {
    const validarAlcanceDiosRegla = (...args: Parameters<((endpointId: string) => void)>) => {
        const { buildDiosReglaSaMetasMap, tenantGlobalActor, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel } = getContext();
        const ejecutar = (endpointId: string): void => {
            const metaById = buildDiosReglaSaMetasMap();
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const tenants = getDiosReglaTenantsSel(endpointId);
            const effectiveTenants = tenants.length ? tenants : jwtSa ? [jwtSa] : [];
            if (!effectiveTenants.length) {
                throw new Error('Selecciona al menos un Tenant SuperAdmin para la regla DIOS.');
            }
            const usuariosMap = getDiosReglaUsuariosPorTenantSel(endpointId);
            for (const saId of effectiveTenants) {
                const meta = metaById.get(saId);
                if (!requiereSelectorUsuariosSa(meta))
                    continue;
                const sel = usuariosMap[saId] ?? [];
                if (!sel.length) {
                    throw new Error(`El tenant ${formatSaUsuarioParametrizarLabel(meta || { id: saId })} tiene varios usuarios: elige al menos uno.`);
                }
            }
        };
        return ejecutar(...args);
    };
    const labelUsuarioDesdeJerarquia = (...args: Parameters<((u: unknown) => string)>) => {
        const ejecutar = (u: unknown): string => {
            const perfil = leerProp(u, 'perfil') ?? leerProp(u, 'perfilGlobal') ?? null;
            const nombre = [leerProp(perfil, 'nombre'), leerProp(perfil, 'apellido')].filter(Boolean).join(' ').trim();
            const correo = String(leerProp(u, 'correo') || '').trim();
            const rol = String(leerProp(u, 'rol') || '').trim();
            const base = nombre || correo || String(leerProp(u, 'iud') || leerProp(u, '_id') || '').trim();
            return rol ? `${base} · ${rol}` : base;
        };
        return ejecutar(...args);
    };
    const buscarNodoTenantGlobalEnArbol = (...args: Parameters<((nodos: unknown[], tgId: string) => unknown)>) => {
        const ejecutar = (nodos: unknown[], tgId: string): unknown => {
            const idBuscado = String(tgId || '').trim();
            if (!idBuscado || !Array.isArray(nodos))
                return null;
            for (const n of nodos) {
                const id = String(leerProp(n, 'tenantGlobal', 'iud') || leerProp(n, 'tenantGlobal', '_id') || '').trim();
                if (id === idBuscado)
                    return n;
                const subs = comoLista(leerProp(n, 'subTenantGlobales'));
                const found = buscarNodoTenantGlobalEnArbol(subs, idBuscado);
                if (found)
                    return found;
            }
            return null;
        };
        return ejecutar(...args);
    };
    const endpointEsReglasGlobalesJerarquia = ((...args: Parameters<((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas")>) => {
        const ejecutar = (endpointId: string) => endpointId === 'tenant-crear-global-reglas' || endpointId === 'tenant-actualizar-global-reglas';
        return ejecutar(...args);
    }) as ((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas");
    const endpointExcluyeUsuariosSuperAdminEnTenantGlobal = ((...args: Parameters<((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas" | "perm-usuario-tenant-global")>) => {
        const ejecutar = (endpointId: string) => endpointEsReglasGlobalesJerarquia(endpointId) || endpointId === 'perm-usuario-tenant-global';
        return ejecutar(...args);
    }) as ((endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas" | "perm-usuario-tenant-global");
    const rolExcluirReglasGlobales = (...args: Parameters<((rolRaw: unknown) => boolean)>) => {
        const ejecutar = (rolRaw: unknown): boolean => {
            const r = String(rolRaw || '')
                .trim()
                .toUpperCase()
                .normalize('NFD')
                .replace(/\s+/g, ' ');
            if (!r)
                return false;
            if (r === 'DIOS' || r === 'SUPERADMIN')
                return true;
            if (r.includes('SUPERADMIN') && !r.includes('ADMINISTRAD'))
                return true;
            return false;
        };
        return ejecutar(...args);
    };
    const collectUsuariosListaParaTenantGlobal = (...args: Parameters<((jerarquia: unknown, tenantGlobalId: string, opts?: {
        globalesReglas?: boolean;
    }) => {
        id: string;
        label: string;
    }[])>) => {
        const ejecutar = (jerarquia: unknown, tenantGlobalId: string, opts?: {
            globalesReglas?: boolean;
        }): {
            id: string;
            label: string;
        }[] => {
            const globalesReglas = opts?.globalesReglas === true;
            const tgId = String(tenantGlobalId || '').trim();
            const lista: {
                id: string;
                label: string;
            }[] = [];
            const extraerUsuario = (u: unknown) => {
                if (globalesReglas && rolExcluirReglasGlobales(leerProp(u, 'rol')))
                    return;
                const id = String(leerProp(u, 'iud') || leerProp(u, '_id') || '').trim();
                if (!id)
                    return;
                lista.push({ id, label: labelUsuarioDesdeJerarquia(u) });
            };
            const extraerDeNodo = (nodo: unknown) => {
                const uArr = comoLista(leerProp(nodo, 'usuarios'));
                uArr.forEach((u) => extraerUsuario(u));
                if (!globalesReglas) {
                    const saRama = comoLista(leerProp(nodo, 'usuariosTenantSuperAdmin'));
                    saRama.forEach((u) => extraerUsuario(u));
                }
                const hijos = comoLista(leerProp(nodo, 'hijos'));
                hijos.forEach((h) => extraerDeNodo(h));
                const corps = comoLista(leerProp(nodo, 'corporativos'));
                corps.forEach((c) => extraerDeNodo(c));
                const subs = comoLista(leerProp(nodo, 'subTenantGlobales'));
                subs.forEach((s) => extraerDeNodo(s));
            };
            const tgRows: unknown[] = comoLista(leerProp(jerarquia, 'tenantsGlobales'));
            if (tgId) {
                const tgMatch = buscarNodoTenantGlobalEnArbol(tgRows, tgId) ||
                    tgRows.find((tg) => String(leerProp(tg, 'tenantGlobal', 'iud') || leerProp(tg, 'tenantGlobal', '_id') || '').trim() === tgId);
                if (tgMatch)
                    extraerDeNodo(tgMatch);
            }
            else {
                tgRows.forEach((tg) => extraerDeNodo(tg));
            }
            return Array.from(new Map(lista.map((u) => [u.id, u])).values());
        };
        return ejecutar(...args);
    };
    return { validarAlcanceDiosRegla, labelUsuarioDesdeJerarquia, buscarNodoTenantGlobalEnArbol, endpointEsReglasGlobalesJerarquia, endpointExcluyeUsuariosSuperAdminEnTenantGlobal, rolExcluirReglasGlobales, collectUsuariosListaParaTenantGlobal };
}
