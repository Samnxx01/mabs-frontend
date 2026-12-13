/**
 * @module
 * Datos, calculos y envio de renovacion del panel de membresia (movido tal cual desde MembershipDashboard).
 * Los calculos puros estan en services/membresia/referidosMembresia.
 * 
 * Capas y carga:
 * - Service: membershipDashboardService (GET /api/referido/listarMiMembresia y POST /api/referido/membresias/{relacionId}/enviar-renovacion).
 * - Cuando llama: al montar, tras enviar una renovacion y ante avisos en tiempo real del alcance referidos.
 * - Entrega cargando, totales, listas ordenadas, alertas de vigencia y el envio. Cache: NO EXISTE.
 * - Limpieza: la suscripcion la retira useComisionesRealtime.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { useAuth } from '@/app/providers/AuthProvider';
import { getReferidoListarMiMembresia, postReferidoMembresiasEnviarRenovacion } from '@/app/services/membresia/membershipDashboardService';
import {
    clasificarVigencias,
    idsConUsuario,
    isReferidoRelacion,
    isVoucher,
    ordenarPorJerarquia,
    resolverTotalesUsuario,
    sanitizeReferidosResponse,
    sumarVouchers,
    vouchersDelReferido,
    vouchersFueraDeLista,
    type ReferidoRelacion,
    type ReferidosResponse,
    type Voucher,
} from '@/app/services/membresia/referidosMembresia';

export function useMembershipDashboard(user: ReturnType<typeof useAuth>['user'], isAuthenticated: boolean) {
    const [referidosData, setReferidosData] = useState<ReferidosResponse | null>(null);
    const [loadingReferidos, setLoadingReferidos] = useState<boolean>(true);
    const [enviandoRenovacionId, setEnviandoRenovacionId] = useState<string | null>(null);
    const tenantScope = user?.auth?.tenantScope;
    const tieneTenant = Boolean(
        isAuthenticated && (
            tenantScope?.tenantSuperAdminId ||
            tenantScope?.tenantGlobalId ||
            tenantScope?.tenantCorporativoId ||
            user?.tenantSuperAdminId ||
            user?.tenantGlobalId ||
            user?.tenantCorporativoId ||
            user?.perfil?.tenantSuperAdminId ||
            user?.perfil?.tenantGlobalId ||
            user?.perfil?.tenantCorporativoId
        )
    );

    /** Lee los referidos sin marcar la carga; solo usa setters y servicios, por eso su referencia es estable. */
    const leerReferidos = useCallback((): Promise<void> => getReferidoListarMiMembresia()
        .then((response) => { setReferidosData(sanitizeReferidosResponse(response)); })
        .catch((err) => {
            console.error('Error al cargar datos de referidos:', err);
            toast.error('Error al cargar datos de referidos');
        })
        .finally(() => { setLoadingReferidos(false); }), []);

    /** Recarga a petición (o por tiempo real): marca la carga y vuelve a leer. */
    const fetchReferidos = useCallback(async (): Promise<void> => {
        setLoadingReferidos(true);
        await leerReferidos();
    }, [leerReferidos]);

    // En el montaje `loadingReferidos` ya nace en true.
    useEffect(() => {
        void leerReferidos();
    }, [leerReferidos]);

    // Tiempo real: comisiones/red del usuario (scope 'referidos'); solo se vuelve a consultar.
    useComisionesRealtime((evento) => {
        if (evento?.scopes?.includes('referidos')) return fetchReferidos();
    });

    const handleEnviarRenovacion = async (referido: ReferidoRelacion): Promise<void> => {
        if (!referido.relacionId || enviandoRenovacionId) return;
        try {
            setEnviandoRenovacionId(referido.relacionId);
            const response = await postReferidoMembresiasEnviarRenovacion(referido);
            toast.success(response?.msg || 'Correo de renovación enviado.');
            await fetchReferidos();
        } catch (error) {
            const message = error instanceof Error ? error.message : 'No fue posible enviar el correo de renovación.';
            toast.error(message);
        } finally {
            setEnviandoRenovacionId(null);
        }
    };

    const misDatos = referidosData?.usuarios?.[0];
    const totales = misDatos ? resolverTotalesUsuario(misDatos) : null;
    const totalReferrals = misDatos?.referidos?.length || 0;
    const totalEarnings = totales?.saldoActual ?? 0;
    const totalPagado = totales?.totalPagado ?? 0;
    const totalPendiente = totales?.totalPendiente ?? 0;
    const visibleVouchers = (misDatos?.vouchers ?? []).filter(isVoucher);
    const visibleReferidos = (misDatos?.referidos ?? []).filter(isReferidoRelacion);
    const totalMontoVouchers = totales?.totalGenerado ?? sumarVouchers(visibleVouchers);

    /** Orden por nivel de generación (jerarquía), luego por fecha de relación */
    const referidosOrdenJerarquia = useMemo(() => ordenarPorJerarquia(visibleReferidos), [visibleReferidos]);

    const alertasVigencia = useMemo(() => clasificarVigencias(visibleReferidos), [visibleReferidos]);

    const idsReferidosConUsuario = useMemo(() => idsConUsuario(visibleReferidos), [visibleReferidos]);

    const vouchersSinReferidoEnLista = useMemo(
        () => vouchersFueraDeLista(visibleVouchers, idsReferidosConUsuario),
        [visibleVouchers, idsReferidosConUsuario],
    );

    const vouchersDeReferido = (ref: ReferidoRelacion): Voucher[] => vouchersDelReferido(ref, visibleVouchers);

    return { loadingReferidos, enviandoRenovacionId, tieneTenant, handleEnviarRenovacion, misDatos, totalReferrals, totalEarnings, totalPagado, totalPendiente, visibleVouchers, visibleReferidos, totalMontoVouchers, referidosOrdenJerarquia, alertasVigencia, vouchersSinReferidoEnLista, sumarVouchers, vouchersDeReferido };
}
