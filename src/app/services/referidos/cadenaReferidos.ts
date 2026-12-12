/**
 * @module
 * Respuesta de /referido/listarSaldoRefere y armado de la cadena de referidos de una comisión.
 * Movido tal cual desde GestionReferidosPartes y GestionReferidos. Funciones puras.
 */
import { isOpaqueDocumentId, resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { isVoucher } from './totalesComisiones';

export interface Voucher {
    _id: string;
    referidoId: string;
    referidoCorreo?: string | null;
    referidoNombre?: string | null;
    referidoApellido?: string | null;
    montoGanado: number;
    ciclo: number;
    fecha: string;
    status: 'pendiente' | 'pagado';
    motivo: string;
    commissionlevel?: string;
}

export interface UsuarioReferido {
    usuarioId: string;
    correo: string;
    nombre?: string;
    saldoInicial: number;
    saldoActual: number;
    totalGenerado?: number;
    totalPagado: number;
    totalPendiente: number;
    vouchers: Voucher[];
}

export interface ReferidosResponse {
    ok: boolean;
    esAdmin: boolean;
    usuarios: UsuarioReferido[];
}

/** Quita usuarios y vouchers vacíos de la respuesta. */
export const sanitizeReferidosResponse = (response: ReferidosResponse): ReferidosResponse => ({
    ...response,
    usuarios: (response?.usuarios ?? [])
        .filter(Boolean)
        .map((usuario) => ({
            ...usuario,
            vouchers: (usuario.vouchers ?? []).filter(isVoucher),
        })),
});

export interface UserDetail {
    _id: string;
    /** Puede faltar: la API no siempre devuelve el correo del referido. */
    correo?: string;
    nombre?: string;
    apellido?: string;
}

export interface VoucherDetail extends Voucher {
    usuarioPropietario?: UserDetail;
    usuarioReferido?: UserDetail;
}

export interface ReferralChainNode {
    usuarioId: string;
    correo: string;
    nombre?: string;
    isOrigen: boolean;
    isDestino: boolean;
    isCurrent: boolean;
}

/** Guarda el usuario en la caché bajo todos sus identificadores. */
export const cacheUserDetail = (
    cache: Map<string, UserDetail>,
    user: { _id?: string; iud?: string; id?: string; correo?: string; nombre?: string; apellido?: string }
): void => {
    const detail: UserDetail = {
        _id: resolveEntityPublicId(user),
        correo: user.correo,
        nombre: user.nombre,
        apellido: user.apellido,
    };
    const keys = new Set(
        [user.iud, user._id, user.id, detail._id].map((v) => String(v || '').trim()).filter(Boolean)
    );
    keys.forEach((key) => cache.set(key, detail));
};

export const resolveNodeCorreo = (
    usuarioId: string,
    usuario: UsuarioReferido | undefined,
    hints: {
        referidoId: string;
        referidoCorreo?: string | null;
        referidoNombre?: string | null;
        propietarioId: string;
        propietarioCorreo?: string;
        propietarioNombre?: string | null;
    }
): string => {
    if (usuario?.correo) return usuario.correo;
    if (usuarioId === hints.referidoId && hints.referidoCorreo) return hints.referidoCorreo;
    if (usuarioId === hints.propietarioId && hints.propietarioCorreo) return hints.propietarioCorreo;
    if (isOpaqueDocumentId(usuarioId)) return 'Correo no disponible';
    return usuarioId;
};

export const resolveNodeNombre = (
    usuarioId: string,
    usuario: UsuarioReferido | undefined,
    hints: {
        referidoId: string;
        referidoNombre?: string | null;
        propietarioId: string;
        propietarioNombre?: string | null;
    }
): string | undefined => {
    if (usuario?.nombre) return usuario.nombre;
    if (usuarioId === hints.referidoId && hints.referidoNombre) return hints.referidoNombre;
    if (usuarioId === hints.propietarioId && hints.propietarioNombre) return hints.propietarioNombre;
    return undefined;
};

export const buildReferralChain = (
    voucherReferidoId: string,
    propietarioId: string,
    allUsuarios: UsuarioReferido[],
    hints: {
        referidoCorreo?: string | null;
        referidoNombre?: string | null;
        propietarioCorreo?: string;
        propietarioNombre?: string | null;
    } = {}
): ReferralChainNode[] => {
    const userMap = new Map<string, UsuarioReferido>();
    allUsuarios.forEach((u) => userMap.set(u.usuarioId, u));

    const correoHints = {
        referidoId: voucherReferidoId,
        referidoCorreo: hints.referidoCorreo,
        referidoNombre: hints.referidoNombre,
        propietarioId,
        propietarioCorreo: hints.propietarioCorreo,
        propietarioNombre: hints.propietarioNombre,
    };

    const findUpstream = (targetId: string): string | null => {
        for (const u of allUsuarios) {
            for (const v of (u.vouchers ?? []).filter(isVoucher)) {
                if (v.referidoId === targetId) return u.usuarioId;
            }
        }
        return null;
    };

    const upstreamChain: string[] = [];
    let current: string | null = voucherReferidoId;
    const visited = new Set<string>();

    while (current && !visited.has(current)) {
        visited.add(current);
        upstreamChain.unshift(current);
        current = findUpstream(current);
        if (upstreamChain.length > 20) break;
    }

    const chainIds = Array.from(new Set([...upstreamChain, propietarioId]));

    return chainIds.map((id, index) => {
        const u = userMap.get(id);
        const correo = resolveNodeCorreo(id, u, correoHints);
        const nombre = resolveNodeNombre(id, u, correoHints);
        return {
            usuarioId: id,
            correo,
            nombre,
            isOrigen: index === 0,
            isDestino: index === chainIds.length - 1,
            isCurrent: id === voucherReferidoId,
        };
    });
};

/** Recibo de la comisión: datos del voucher más propietario y referido (con respaldo si no están en registro). */
export const armarDetalleVoucher = (
    voucher: Voucher,
    usuarioPropietarioId: string,
    usuarioPropietarioEmail: string,
    propietario: UserDetail | null,
    referido: UserDetail | null,
): VoucherDetail => ({
    ...voucher,
    usuarioPropietario: propietario || {
        _id: usuarioPropietarioId,
        correo: isOpaqueDocumentId(usuarioPropietarioEmail) ? 'No disponible' : usuarioPropietarioEmail,
    },
    usuarioReferido: referido || {
        _id: voucher.referidoId,
        correo: voucher.referidoCorreo || 'No disponible',
        nombre: voucher.referidoNombre || undefined,
        apellido: voucher.referidoApellido || undefined,
    },
});

/** Enriquecer nodos del propietario y referido con datos ya consultados. */
export const enriquecerExtremosCadena = (
    chain: ReferralChainNode[],
    voucher: Voucher,
    usuarioPropietarioId: string,
    usuarioPropietarioEmail: string,
    propietario: UserDetail | null,
    referido: UserDetail | null,
): ReferralChainNode[] =>
    chain.map((node) => {
        if (node.usuarioId === usuarioPropietarioId) {
            return {
                ...node,
                correo: propietario?.correo || usuarioPropietarioEmail || node.correo,
                nombre: propietario?.nombre || node.nombre,
            };
        }
        if (node.usuarioId === voucher.referidoId) {
            return {
                ...node,
                correo: referido?.correo || voucher.referidoCorreo || node.correo,
                nombre: referido?.nombre || node.nombre,
            };
        }
        return node;
    });

/** Nodos intermedios que aún no tienen correo. */
export const idsSinResolverCadena = (chain: ReferralChainNode[]): string[] =>
    chain
        .filter((node) => isOpaqueDocumentId(node.correo) || node.correo === 'Correo no disponible')
        .map((node) => node.usuarioId);

/** Completa correo y nombre de los nodos sin resolver con las cachés de usuarios. */
export const completarCadenaDesdeCache = (
    chain: ReferralChainNode[],
    fullCache: Map<string, UserDetail>,
    latestCache: Map<string, UserDetail>,
): ReferralChainNode[] =>
    chain.map((node) => {
        if (!isOpaqueDocumentId(node.correo) && node.correo !== 'Correo no disponible') {
            return node;
        }
        const detail = fullCache.get(node.usuarioId) || latestCache.get(node.usuarioId);
        if (!detail?.correo) return node;
        return {
            ...node,
            correo: detail.correo,
            nombre: detail.nombre,
        };
    });
