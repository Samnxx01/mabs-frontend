import { apiFetch } from './api';

export interface HealthStatusItem {
    status: 'ok' | 'error';
}

export interface HealthResponse {
    ok: boolean;
    status: 'ok' | 'degraded';
    timestamp: string;
    /** Tiempo de validación parametrizado en el servidor. */
    refrescoSegundos?: number;
    base_de_datos: {
        mongodb: HealthStatusItem;
    };
    servicios_externos: {
        wompi: HealthStatusItem;
        dian: HealthStatusItem;
        brevo: HealthStatusItem;
    };
}

export const getHealthStatus = async (): Promise<HealthResponse> => {
    // Endpoint público; permite que el navegador adjunte una sesión cookie si existe,
    // pero no envía token de cabecera ni provoca cierre de sesión ante 401.
    return apiFetch('/api/health', { method: 'GET', logoutOn401: false });
};

export interface DianPingData {
    ok: boolean;
    latencyMs: number;
    ambiente?: string;
    respuestaDian?: Record<string, unknown>;
    error?: string;
}

export interface DianPingResponse {
    ok: boolean;
    data: DianPingData;
}

export const pingDianSoap = async (): Promise<DianPingResponse> => {
    return apiFetch('/api/health/dian-ping', { method: 'GET', useAuth: false, logoutOn401: false });
};
