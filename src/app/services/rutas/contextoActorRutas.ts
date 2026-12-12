/** Lectura del actor autenticado (JWT y usuario guardado) para decidir qué navegación corresponde. */
import { getAuthToken } from '@/app/services/sesionService';
import type { AdminActorTipo } from './rutasTipos';

/** Colección de la que sale el sidebar según el tipo de actor (informativo). */
export const resolveSidebarSourceCollection = (actorTipo: AdminActorTipo): string | null => {
    if (actorTipo === 'SUPERADMIN') return 'rutasSeguridad';
    if (actorTipo === 'GLOBAL') return 'herenciaGlobal';
    if (actorTipo === 'CORPORATIVO') return 'herenciaCorporativa';
    if (actorTipo === 'CLIENTE') return 'herenciaCliente';
    return null;
};

/** Usa el actor informado si es válido; si no, lo deduce del token. */
export const resolveEffectiveAdminActorTipo = (actorTipo?: string | null): AdminActorTipo => {
    const validActorTipos: string[] = ['SUPERADMIN', 'GLOBAL', 'CORPORATIVO', 'CLIENTE'];
    const actorNormalizado = String(actorTipo || '').trim().toUpperCase();
    if (actorNormalizado && actorNormalizado !== 'UNKNOWN' && validActorTipos.includes(actorNormalizado)) {
        return actorNormalizado as AdminActorTipo;
    }
    return resolveAdminActorTipoFromToken();
};

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
    try {
        const parts = String(token || '').split('.');
        if (parts.length < 2) return null;
        const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
        const decoded = globalThis.atob(padded);
        return JSON.parse(decoded) as Record<string, unknown>;
    } catch {
        return null;
    }
};

/**
 * El token guardado suele ser JWT cifrado (`iv:hex`) por el backend; no es legible con decodeJwtPayload.
 * El login persiste el mismo contexto en `localStorage.user` — úsalo como respaldo para actorTipo / scope.
 */
const readTenantScopeAndRolFromStoredUser = (): {
    tenantScope: {
        tenantCorporativoId?: string;
        tenantGlobalId?: string;
        tenantSuperAdminId?: string;
    };
    rol: string;
    /** El usuario guardado tiene rol corporativo, marco de afiliado o contexto de cliente. */
    esAfiliadoCliente?: boolean;
} => {
    try {
        const raw = localStorage.getItem('user');
        if (!raw) return { tenantScope: {}, rol: '' };
        const u = JSON.parse(raw) as {
            rol?: string;
            role?: string;
            tenantSuperAdminId?: string | null;
            tenantGlobalId?: string | null;
            tenantCorporativoId?: string | null;
            auth?: {
                tenantScope?: Record<string, string | null | undefined>;
                rolCorporativoScope?: { rolCorporativoId?: string | null };
                afiliadoScope?: { rolCorporativoId?: string | null; marcoId?: string | null };
            };
            rolCorporativoScope?: { rolCorporativoId?: string | null };
            afiliadoScope?: { rolCorporativoId?: string | null; marcoId?: string | null };
            contextoCliente?: unknown;
        };
        const ts = u.auth?.tenantScope;
        const rc = u.auth?.rolCorporativoScope ?? u.rolCorporativoScope;
        const af = u.auth?.afiliadoScope ?? u.afiliadoScope;
        return {
            tenantScope: {
                tenantCorporativoId:
                    String(ts?.tenantCorporativoId ?? u.tenantCorporativoId ?? '').trim() || undefined,
                tenantGlobalId: String(ts?.tenantGlobalId ?? u.tenantGlobalId ?? '').trim() || undefined,
                tenantSuperAdminId:
                    String(ts?.tenantSuperAdminId ?? u.tenantSuperAdminId ?? '').trim() || undefined,
            },
            rol: String(u.rol || u.role || '').trim().toUpperCase(),
            esAfiliadoCliente: Boolean(
                rc?.rolCorporativoId || af?.rolCorporativoId || af?.marcoId || u.contextoCliente
            ),
        };
    } catch {
        return { tenantScope: {}, rol: '', esAfiliadoCliente: false };
    }
};

/** Tipo de actor deducido del JWT con respaldo en el usuario guardado; `UNKNOWN` si no se puede. */
export const resolveAdminActorTipoFromToken = (): AdminActorTipo => {
    try {
        const token = getAuthToken();
        if (!token) return 'UNKNOWN';

        const payload = decodeJwtPayload(token) as {
            auth?: {
                tenantScope?: Record<string, string | null | undefined>;
                rolCorporativoScope?: { rolCorporativoId?: string };
                afiliadoScope?: { rolCorporativoId?: string; marcoId?: string };
            };
            tenantScope?: Record<string, string | null | undefined>;
            rol?: { rol?: string } | string;
        } | null;
        const jwtTenantScope = payload?.auth?.tenantScope || payload?.tenantScope || {};
        const jwtRol = String(
            (typeof payload?.rol === 'object' ? payload?.rol?.rol : payload?.rol) ?? ''
        )
            .trim()
            .toUpperCase();

        const stored = readTenantScopeAndRolFromStoredUser();
        const tenantScope = {
            tenantCorporativoId:
                String(jwtTenantScope?.tenantCorporativoId ?? '').trim() ||
                String(stored.tenantScope.tenantCorporativoId ?? '').trim(),
            tenantGlobalId:
                String(jwtTenantScope?.tenantGlobalId ?? '').trim() ||
                String(stored.tenantScope.tenantGlobalId ?? '').trim(),
            tenantSuperAdminId:
                String(jwtTenantScope?.tenantSuperAdminId ?? '').trim() ||
                String(stored.tenantScope.tenantSuperAdminId ?? '').trim(),
        };
        const rol = jwtRol || stored.rol;
        const rolCompact = rol.replace(/\s+/g, '');
        const rolEsSuperAdmin =
            rolCompact.includes('SUPERADMIN') ||
            rolCompact.includes('SUPER_ADMIN') ||
            rol === 'SUPERADMIN' ||
            rol === 'SUPER_ADMIN';
        const jwtAfiliado = Boolean(
            payload?.auth?.rolCorporativoScope?.rolCorporativoId ||
                payload?.auth?.afiliadoScope?.rolCorporativoId ||
                payload?.auth?.afiliadoScope?.marcoId
        );
        const actorTipoDetectado = String(tenantScope?.tenantCorporativoId || '').trim()
            ? 'CORPORATIVO'
            : String(tenantScope?.tenantGlobalId || '').trim()
                ? 'GLOBAL'
                : String(tenantScope?.tenantSuperAdminId || '').trim()
                    ? 'SUPERADMIN'
                    : jwtAfiliado || stored.esAfiliadoCliente || ['CLIENTE', 'INVITADO'].includes(rol)
                        ? 'CLIENTE'
                        : rolEsSuperAdmin
                            ? 'SUPERADMIN'
                            : ['DIOS', 'DESAROLLADOR'].includes(rol)
                                ? 'SUPERADMIN'
                                : 'UNKNOWN';

        return actorTipoDetectado as AdminActorTipo;
    } catch {
        return 'UNKNOWN';
    }
};

/**
 * Un usuario no principal en un rol/tenant que tiene principal pierde la herencia establecida del tenant
 * (el servidor lo informa en la sesión). Para él el menú se filtra por sus propias herencias aunque no tenga
 * ninguna: vacío significa sin vistas, no "todo el catálogo".
 */
export const herenciaTenantCancelada = (): boolean => {
    try {
        return JSON.parse(localStorage.getItem('user') || 'null')?.herenciaTenantCancelada === true;
    } catch {
        return false;
    }
};

/** Usuario afiliado / rol corporativo con sesión (no debe ver navbar de invitado). */
export const esUsuarioRolCorporativoAutenticado = (): boolean => {
    const token = getAuthToken();
    if (!token) return false;

    const stored = readTenantScopeAndRolFromStoredUser();
    if (stored.esAfiliadoCliente) return true;
    if (String(stored.tenantScope.tenantCorporativoId || '').trim()) return true;

    try {
        const payload = decodeJwtPayload(token) as {
            auth?: {
                rolCorporativoScope?: { rolCorporativoId?: string | null };
                afiliadoScope?: { rolCorporativoId?: string | null; marcoId?: string | null };
                tenantScope?: { tenantCorporativoId?: string | null };
            };
        } | null;
        const auth = payload?.auth;
        if (String(auth?.rolCorporativoScope?.rolCorporativoId || '').trim()) return true;
        if (String(auth?.afiliadoScope?.rolCorporativoId || auth?.afiliadoScope?.marcoId || '').trim()) {
            return true;
        }
        if (String(auth?.tenantScope?.tenantCorporativoId || '').trim()) return true;
    } catch {
        /* ignore */
    }

    return false;
};
