/**
 * @module
 * Datos y detalle de comisión de GestionReferidos, movidos tal cual desde el componente.
 * Reglas puras en services/referidos; HTTP en services/admin/gestionReferidosService.
 */
import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { getReferidoListarSaldoRefere, getRegistroListarRegistro } from '@/app/services/admin/gestionReferidosService';
import {
    armarDetalleVoucher,
    buildReferralChain,
    cacheUserDetail,
    completarCadenaDesdeCache,
    enriquecerExtremosCadena,
    idsSinResolverCadena,
    sanitizeReferidosResponse,
    type ReferidosResponse,
    type ReferralChainNode,
    type UserDetail,
    type Voucher,
    type VoucherDetail,
} from '@/app/services/referidos/cadenaReferidos';

/** Carga los saldos de referidos (con actualización en vivo) y abre el recibo de una comisión. */
export function useGestionReferidos() {
    const [loading, setLoading] = useState<boolean>(true);
    const [data, setData] = useState<ReferidosResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [selectedVoucher, setSelectedVoucher] = useState<VoucherDetail | null>(null);
    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [loadingVoucherDetail, setLoadingVoucherDetail] = useState<boolean>(false);
    const [usersCache, setUsersCache] = useState<Map<string, UserDetail>>(new Map());
    const [referralChain, setReferralChain] = useState<ReferralChainNode[]>([]);

    // `silencioso`: actualización en vivo (socket). No muestra el spinner de página completa ni un error si falla:
    // se conservan los datos visibles hasta el siguiente aviso.
    /** Lee los saldos sin marcar la carga ni limpiar el error previo. */
    const leerReferidos = (silencioso = false): Promise<void> => getReferidoListarSaldoRefere(import.meta.env.VITE_API_BASE_URL ?? '/api')
        .then((response) => {
            setData(sanitizeReferidosResponse(response));
            if (silencioso) setError(null);
        })
        .catch((err) => {
            if (silencioso) return;
            const errorMessage = err instanceof Error ? err.message : 'Error al cargar datos de referidos';
            setError(errorMessage);
            toast.error(errorMessage);
        })
        .finally(() => {
            if (!silencioso) setLoading(false);
        });

    const fetchReferidos = async (silencioso = false): Promise<void> => {
        if (!silencioso) { setLoading(true); setError(null); }
        await leerReferidos(silencioso);
    };

    useEffect(() => {
        // Al montar `loading` ya nace en true y `error` en null: solo se lee.
        void leerReferidos();
    }, []);

    // Comisiones y red en tiempo real: cada cambio del servidor actualiza las tarjetas sin recargar la página.
    useComisionesRealtime(() => fetchReferidos(true));

    const fetchUserDetails = async (userId: string): Promise<{ user: UserDetail | null; fullCache: Map<string, UserDetail> }> => {
        if (usersCache.has(userId)) {
            return { user: usersCache.get(userId)!, fullCache: usersCache };
        }
        try {
            const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
            const response = await getRegistroListarRegistro(API_BASE_URL);
            if (response?.usuarios) {
                const newCache = new Map(usersCache);
                response.usuarios.forEach((user: UserDetail & { iud?: string; id?: string }) => {
                    cacheUserDetail(newCache, user);
                });
                setUsersCache(newCache);
                return { user: newCache.get(userId) || null, fullCache: newCache };
            }
            return { user: null, fullCache: usersCache };
        } catch (error) {
            console.error('Error al obtener detalles del usuario:', error);
            return { user: null, fullCache: usersCache };
        }
    };

    // DEFECTO CONOCIDO: GestionReferidos no usa este manejador, así que el detalle del recibo no se puede abrir.
    const handleVoucherClick = async (voucher: Voucher, usuarioPropietarioId: string, usuarioPropietarioEmail: string): Promise<void> => {
        setLoadingVoucherDetail(true);
        setModalOpen(true);
        setReferralChain([]);

        try {
            const [propietarioResult, referidoResult] = await Promise.all([
                fetchUserDetails(usuarioPropietarioId),
                fetchUserDetails(voucher.referidoId)
            ]);

            const propietario = propietarioResult.user;
            const referido = referidoResult.user;

            const latestCache = propietarioResult.fullCache.size >= referidoResult.fullCache.size
                ? propietarioResult.fullCache
                : referidoResult.fullCache;

            const voucherDetail = armarDetalleVoucher(voucher, usuarioPropietarioId, usuarioPropietarioEmail, propietario, referido);

            setSelectedVoucher(voucherDetail);

            if (data?.usuarios) {
                const chain = buildReferralChain(
                    voucher.referidoId,
                    usuarioPropietarioId,
                    data.usuarios,
                    {
                        referidoCorreo: voucher.referidoCorreo,
                        referidoNombre: voucher.referidoNombre,
                        propietarioCorreo: usuarioPropietarioEmail,
                        propietarioNombre: propietario?.nombre,
                    }
                );

                // Enriquecer nodos del propietario y referido con datos ya fetcheados
                const preEnrichedChain = enriquecerExtremosCadena(chain, voucher, usuarioPropietarioId, usuarioPropietarioEmail, propietario, referido);

                // Para nodos intermedios aún sin correo, buscar en cache
                const unresolvedIds = idsSinResolverCadena(preEnrichedChain);

                if (unresolvedIds.length > 0) {
                    const { fullCache } = await fetchUserDetails(unresolvedIds[0]);

                    const enrichedChain = completarCadenaDesdeCache(preEnrichedChain, fullCache, latestCache);
                    setReferralChain(enrichedChain);
                } else {
                    setReferralChain(preEnrichedChain);
                }
            }
        } catch (error) {
            console.error('Error al cargar detalle del voucher:', error);
            toast.error('Error al cargar los detalles del voucher');
        } finally {
            setLoadingVoucherDetail(false);
        }
    };

    return {
        loading,
        data,
        error,
        selectedVoucher,
        modalOpen,
        setModalOpen,
        loadingVoucherDetail,
        referralChain,
        handleVoucherClick,
    };
}
