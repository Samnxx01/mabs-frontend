import { normalizeMembershipPriceFromApi } from "@/app/utils/membershipPlanUtils";

/** Tipos, constantes y utilidades de MembershipPayment, separados del componente y de su hook. */
export type { EstadoTx, ResultadoPago } from "@/app/types/resultadoPago";

export const normalizeMembershipPriceFromApiLegacy = normalizeMembershipPriceFromApi;


export const steps = [
    { title: 'Email', icon: '📧' },
    { title: 'Resumen', icon: '📋' },
    { title: 'Pago', icon: '💳' },
];
