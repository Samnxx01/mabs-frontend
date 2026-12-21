import { apiFetch } from './api';
import type { UserId, ApiResponse, CurrentMembershipData } from '../../types/common';

export interface PaymentData {
    amountInCents: number;
    customerEmail: string;
    reference: string;
}

export interface PaymentResponseData {
    referencia: string;
    correoCliente: string;
    usuarioId: UserId;
    membresiaId: string;
    wompiTransactionId: string;
    wompiStatusInicial: string;
    wompiLink: string;
}

export interface MembershipPaymentResponse extends ApiResponse {
    msg: string;
    data: PaymentResponseData;
}
/**
 * Processes the membership payment through Wompi.
 * This function communicates with the backend to create a Wompi payment transaction
 * and returns the URL to redirect the user for payment.
 *
 * @param {object} paymentData - The payment data.
 * @param {number} paymentData.amountInCents - The amount in COP cents.
 * @param {string} paymentData.customerEmail - The customer's email.
 * @param {string} paymentData.reference - The unique payment reference.
 * @param {string} token - The user's auth token.
 * @returns {Promise<{ wompiRedirectUrl: string }>} The response from the server containing the Wompi URL.
 * Endpoint: POST /pagos/crear-transaccion-wompi (ruta NO EXISTE en el backend)
 * Respuesta: sin respuesta valida
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: providers/MembershipProvider (la pantalla de pago no la usa para pagar)
 */
export const processMembershipPayment = async (paymentData: PaymentData, token: string): Promise<MembershipPaymentResponse> => {
    const data = await apiFetch('/pagos/crear-transaccion-wompi', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
        body: paymentData,
    });
    return data;
};

/**
 * Extracts the Wompi payment link from the membership payment response.
 * @param {MembershipPaymentResponse} paymentResponse - The payment response from the API.
 * @returns {string} The Wompi payment link.
 */
export const getWompiLinkFromResponse = (paymentResponse: MembershipPaymentResponse): string => {
    return paymentResponse.data.wompiLink;
};

/**
 * Redirects the user to the Wompi payment gateway.
 * @param {string} wompiRedirectUrl - The URL to redirect to.
 */
export const redirectToWompi = (wompiRedirectUrl: string) => {
    if (wompiRedirectUrl) {
        window.location.href = wompiRedirectUrl;
    } else {
        console.error('No Wompi redirect URL provided.');
        throw new Error('No se pudo redirigir a Wompi. URL no válida.');
    }
};

/**
 * Creates a new membership parameterization (type).
 * @param {object} parametrizationData - The data for the new membership type.
 * @param {string} parametrizationData.nombreMembresia - The name of the membership.
 * @param {string} parametrizationData.descripcion - The description of the membership.
 * @param {number} parametrizationData.precioMembresia - The price of the membership.
 * @param {string} metasploitToken - The custom security token for the 'metasploit' header.
 * @returns {Promise<any>} The response from the server.
 */
export interface MembershipParametrizationData {
    nombreMembresia: string;
    descripcion: string;
    precioMembresia: number;
}

/**
 * Endpoint: POST /membresia/seguridad/crear/parametrizacion/membresia (metodo y ruta NO EXISTEN en el backend)
 * Respuesta: sin respuesta valida
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: NO EXISTE.
 * Usado por: providers/MembershipProvider
 */
export const createMembershipParametrization = async (parametrizationData: MembershipParametrizationData, metasploitToken: string): Promise<ApiResponse> => {
    const data = await apiFetch('/membresia/seguridad/crear/parametrizacion/membresia', {
        method: 'POST',
        headers: {
            'metasploit': metasploitToken,
        },
        body: parametrizationData,
    });
    return data;
};

/**
 * Gets the current user's membership data.
 * This is a placeholder and returns mock data.
 * @returns {Promise<CurrentMembershipData>} The membership data.
 */
export const getCurrentMembership = async (): Promise<CurrentMembershipData> => {
    // Simulate an API call
    await new Promise(resolve => setTimeout(resolve, 500));

    // Return mock data
    return {
        status: 'active',
        user: {
            name: 'John Doe',
            email: 'john.doe@example.com',
        },
        membershipType: 'Premium',
        startDate: '2023-01-01',
        endDate: '2024-01-01',
    };
};

/** Un cobro de la membresía propia, con el valor ya en unidades de la moneda. */
export interface PagoMembresiaPropia {
    referencia: string | null;
    valor: number;
    moneda: string | null;
    fecha: string | null;
}

export interface BeneficioMembresiaPropia {
    nombre: string | null;
    fecha: string | null;
    vigenteHasta: string | null;
    /** Cuándo lo canceló un administrador; null si no se canceló. */
    canceladoEn?: string | null;
    /** Cuántos referidos y ventas sostuvieron la activación. */
    referidos: number;
    ventas: number;
}

export interface MiMembresiaData {
    membresia: {
        activa: boolean;
        /** true solo para usuarios con rol global o corporativo; con el rol base no se pide renovar. */
        requiereRenovacion?: boolean;
          pagoOpcional?: boolean;
        tipo: string | null;
        referencia: string | null;
        fechaActivacion: string | null;
        fechaVencimiento: string | null;
    } | null;
    /** Solo viene con membresía inactiva: oferta de renovación según la parametrización de tipos de pago del plan. */
    renovacion?: {
        disponible: boolean;
        requiereCompra?: boolean;
        motivo: string | null;
        enlace: string | null;
        tarifa: {
            nombre: string;
            precio: number;
            moneda: string | null;
            tipoPagos: string | null;
            tipoPagoCodigo: string | null;
            duracionVigenciaHoras: number;
        } | null;
    } | null;
    referidor: { nombre: string; correo: string } | null;
    /** Compra inicial (null si no hubo cobro), renovaciones aprobadas y beneficios aplicados, en orden cronológico. */
    pagos?: {
        inicial: PagoMembresiaPropia | null;
        renovaciones: (PagoMembresiaPropia & { plan: string | null; vigenteHasta: string | null })[];
        /** Activaciones sin cobro; un backend anterior no las envía. */
        beneficios?: BeneficioMembresiaPropia[];
    } | null;
}

/** Vigencia de la copia reciente de la membresía propia (varios componentes la piden a la vez al montar). */
const MI_MEMBRESIA_TTL_MS = 4_000;
/** Las recargas forzadas por evento en tiempo real que llegan juntas comparten una sola petición. */
const MI_MEMBRESIA_FORZADA_COMPARTIDA_MS = 500;
let miMembresiaCache: { at: number; data: MiMembresiaData } | null = null;
let miMembresiaEnCurso: { promesa: Promise<MiMembresiaData>; forzada: boolean; inicio: number } | null = null;

/** Descarta la copia y la petición en curso (cambio de sesión o cambio conocido de la membresía). */
export const invalidarMiMembresiaCache = (): void => {
    miMembresiaCache = null;
    miMembresiaEnCurso = null;
};

if (typeof window !== 'undefined') {
    // Otra sesión no debe ver la membresía de la anterior.
    window.addEventListener('mabs-auth-changed', invalidarMiMembresiaCache);
}

/**
 * Membresía propia del usuario autenticado y quién lo refirió (pestaña Membresía del perfil, modal de renovación y
 * generador de enlaces). Las lecturas simultáneas comparten una sola petición y se reutiliza una copia de 4 s;
 * `forzar` (eventos en tiempo real) ignora la copia para traer el estado actual.
 * Endpoint: GET /api/membresia/seguridad/mi-membresia
 * Respuesta: { membresia, pagos, renovacion, referidor }
 * Errores: el cliente HTTP lanza ante no 2xx y fallo de red. Cache: copia de 4 s y peticion en curso compartida; se invalida con mabs-auth-changed.
 * Usado por: hooks/useMiMembresia, hooks/membresia/useMembresiaPerfil
 */
export const getMiMembresia = async (forzar = false): Promise<MiMembresiaData> => {
    const ahora = Date.now();
    if (!forzar && miMembresiaCache && ahora - miMembresiaCache.at < MI_MEMBRESIA_TTL_MS) return miMembresiaCache.data;
    const enCurso = miMembresiaEnCurso;
    if (enCurso && (!forzar || (enCurso.forzada && ahora - enCurso.inicio < MI_MEMBRESIA_FORZADA_COMPARTIDA_MS))) {
        return enCurso.promesa;
    }
    const promesa = (async () => {
        const resp = await apiFetch('/api/membresia/seguridad/mi-membresia', { method: 'GET' });
        return (resp?.data ?? { membresia: null, referidor: null }) as MiMembresiaData;
    })();
    const entrada = { promesa, forzada: forzar, inicio: ahora };
    miMembresiaEnCurso = entrada;
    try {
        const data = await promesa;
        // Solo guarda si no se invalidó ni la reemplazó una petición más nueva mientras tanto.
        if (miMembresiaEnCurso === entrada) miMembresiaCache = { at: Date.now(), data };
        return data;
    } finally {
        if (miMembresiaEnCurso === entrada) miMembresiaEnCurso = null;
    }
};
