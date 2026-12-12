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
    const labelUsuarioDesdeJerarquia = (...args: Parameters<((u: any) => string)>) => {
        const ejecutar = (u: any): string => {
            const perfil = u?.perfil ?? u?.perfilGlobal ?? null;
            const nombre = [perfil?.nombre, perfil?.apellido].filter(Boolean).join(' ').trim();
            const correo = String(u?.correo || '').trim();
            const rol = String(u?.rol || '').trim();
            const base = nombre || correo || String(u?.iud || u?._id || '').trim();
            return rol ? `${base} · ${rol}` : base;
        };
        return ejecutar(...args);
    };
    const buscarNodoTenantGlobalEnArbol = (...args: Parameters<((nodos: any[], tgId: string) => any | null)>) => {
        const ejecutar = (nodos: any[], tgId: string): any | null => {
            const idBuscado = String(tgId || '').trim();
            if (!idBuscado || !Array.isArray(nodos))
                return null;
            for (const n of nodos) {
                const id = String(n?.tenantGlobal?.iud || n?.tenantGlobal?._id || '').trim();
                if (id === idBuscado)
                    return n;
                const subs = Array.isArray(n?.subTenantGlobales) ? n.subTenantGlobales : [];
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
    const collectUsuariosListaParaTenantGlobal = (...args: Parameters<((jerarquia: any, tenantGlobalId: string, opts?: {
        globalesReglas?: boolean;
    }) => {
        id: string;
        label: string;
    }[])>) => {
        const ejecutar = (jerarquia: any, tenantGlobalId: string, opts?: {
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
            const extraerUsuario = (u: any) => {
                if (globalesReglas && rolExcluirReglasGlobales(u?.rol))
                    return;
                const id = String(u?.iud || u?._id || '').trim();
                if (!id)
                    return;
                lista.push({ id, label: labelUsuarioDesdeJerarquia(u) });
            };
            const extraerDeNodo = (nodo: any) => {
                const uArr = Array.isArray(nodo?.usuarios) ? nodo.usuarios : [];
                uArr.forEach(extraerUsuario);
                if (!globalesReglas) {
                    const saRama = Array.isArray(nodo?.usuariosTenantSuperAdmin) ? nodo.usuariosTenantSuperAdmin : [];
                    saRama.forEach(extraerUsuario);
                }
                const hijos = Array.isArray(nodo?.hijos) ? nodo.hijos : [];
                hijos.forEach(extraerDeNodo);
                const corps = Array.isArray(nodo?.corporativos) ? nodo.corporativos : [];
                corps.forEach(extraerDeNodo);
                const subs = Array.isArray(nodo?.subTenantGlobales) ? nodo.subTenantGlobales : [];
                subs.forEach(extraerDeNodo);
            };
            const tgRows: any[] = Array.isArray(jerarquia?.tenantsGlobales) ? jerarquia.tenantsGlobales : [];
            if (tgId) {
                const tgMatch = buscarNodoTenantGlobalEnArbol(tgRows, tgId) ||
                    tgRows.find((tg: any) => String(tg?.tenantGlobal?.iud || tg?.tenantGlobal?._id || '').trim() === tgId);
                if (tgMatch)
                    extraerDeNodo(tgMatch);
            }
            else {
                tgRows.forEach(extraerDeNodo);
            }
            return Array.from(new Map(lista.map((u) => [u.id, u])).values());
        };
        return ejecutar(...args);
    };
    return { validarAlcanceDiosRegla, labelUsuarioDesdeJerarquia, buscarNodoTenantGlobalEnArbol, endpointEsReglasGlobalesJerarquia, endpointExcluyeUsuariosSuperAdminEnTenantGlobal, rolExcluirReglasGlobales, collectUsuariosListaParaTenantGlobal };
}
