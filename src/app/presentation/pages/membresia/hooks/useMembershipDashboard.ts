/**
 * @module
 * Datos, calculos y envio de renovacion del panel de membresia (movido tal cual desde MembershipDashboard).
 * Vive junto a la pagina porque usa los tipos y utilidades de MembershipDashboardPartes.
 * 
 * Capas y carga:
 * - Service: membershipDashboardService (GET /api/referido/listarMiMembresia y POST /api/referido/membresias/{relacionId}/enviar-renovacion).
 * - Cuando llama: al montar, tras enviar una renovacion y ante avisos en tiempo real del alcance referidos.
 * - Entrega cargando, totales, listas ordenadas, alertas de vigencia y el envio. Cache: NO EXISTE.
 * - Limpieza: la suscripcion la retira useComisionesRealtime.
 */
import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { useAuth } from '@/app/providers/AuthProvider';
import { getReferidoListarMiMembresia, postReferidoMembresiasEnviarRenovacion } from '@/app/services/membresia/membershipDashboardService';
import { Voucher, ReferidoRelacion, ReferidosResponse, isVoucher, isReferidoRelacion, sanitizeReferidosResponse, voucherMonto, resolverTotalesUsuario } from '../MembershipDashboardPartes';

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

    useEffect(() => {
        fetchReferidos();
    }, []);


    // Tiempo real: comisiones/red del usuario (scope 'referidos'); solo se vuelve a consultar.
    useComisionesRealtime((evento) => {
        if (evento?.scopes?.includes('referidos')) return fetchReferidos();
    });

    const fetchReferidos = async (): Promise<void> => {
        try {
            setLoadingReferidos(true);
            const response = await getReferidoListarMiMembresia();
            setReferidosData(sanitizeReferidosResponse(response));
        } catch (err) {
            console.error('Error al cargar datos de referidos:', err);
            toast.error('Error al cargar datos de referidos');
        } finally {
            setLoadingReferidos(false);
        }
    };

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
    const totalMontoVouchers = totales?.totalGenerado ?? visibleVouchers.reduce(
        (sum, v) => sum + voucherMonto(v),
        0,
    );

    /** Orden por nivel de generación (jerarquía), luego por fecha de relación */
    const referidosOrdenJerarquia = useMemo(() => {
        const list = [...visibleReferidos];
        list.sort((a, b) => {
            const na = a.nivel ?? 999;
            const nb = b.nivel ?? 999;
            if (na !== nb) return na - nb;
            return new Date(a.fechaRelacion).getTime() - new Date(b.fechaRelacion).getTime();
        });
        return list;
    }, [visibleReferidos]);

    const alertasVigencia = useMemo(() => {
        const ahora = Date.now();
        const limite = ahora + 7 * 24 * 60 * 60 * 1000;
        const conVencimiento = visibleReferidos.filter(ref => ref.membresiaVigencia?.fechaVencimiento);
        return {
            vencidos: conVencimiento.filter(ref => new Date(ref.membresiaVigencia!.fechaVencimiento!).getTime() <= ahora),
            porVencer: conVencimiento.filter(ref => {
                const fecha = new Date(ref.membresiaVigencia!.fechaVencimiento!).getTime();
                return fecha > ahora && fecha <= limite;
            }).sort((a, b) => new Date(a.membresiaVigencia!.fechaVencimiento!).getTime() - new Date(b.membresiaVigencia!.fechaVencimiento!).getTime()),
        };
    }, [visibleReferidos]);

    const idsReferidosConUsuario = useMemo(
        () =>
            new Set(
                visibleReferidos
                    .map((r) => normalizePublicIdForApi(r.usuarioId))
                    .filter(Boolean),
            ),
        [visibleReferidos],
    );

    const vouchersSinReferidoEnLista = useMemo(
        () =>
            visibleVouchers.filter(
                (v) => !idsReferidosConUsuario.has(normalizePublicIdForApi(v.referidoId)),
            ),
        [visibleVouchers, idsReferidosConUsuario],
    );

    const sumarVouchers = (lista: Voucher[]): number =>
        lista.reduce((s, v) => s + voucherMonto(v), 0);

    const vouchersDeReferido = (ref: ReferidoRelacion): Voucher[] => {
        if (ref.vouchers?.length) return ref.vouchers.filter(isVoucher);
        const uid = normalizePublicIdForApi(ref.usuarioId);
        if (!uid) return [];
        return visibleVouchers.filter(
            (v) => normalizePublicIdForApi(v.referidoId) === uid,
        );
    };

    return { loadingReferidos, enviandoRenovacionId, tieneTenant, handleEnviarRenovacion, misDatos, totalReferrals, totalEarnings, totalPagado, totalPendiente, visibleVouchers, visibleReferidos, totalMontoVouchers, referidosOrdenJerarquia, alertasVigencia, vouchersSinReferidoEnLista, sumarVouchers, vouchersDeReferido };
}
