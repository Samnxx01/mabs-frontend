import { apiFetch } from './api';
import type { User, ApiResponse } from '../../types/common';

export interface LoginData {
    correo: string;
    password: string;
}

interface LoginResponse extends ApiResponse {
    msg: string;
    usuario: User;
    /** Ausente en modo cookie: la sesión queda en una cookie HttpOnly. */
    token?: string;
    requiereActualizacion?: boolean;
}

export interface CurrentClientProfileResponse extends ApiResponse {
    ok: boolean;
    perfil: Record<string, unknown> | null;
    msg?: string;
}

export type LoginCredentials = LoginData | { id_token: string };

export const login = async (loginData: LoginCredentials): Promise<LoginResponse> => {
    const google = 'id_token' in loginData;
    if (google) console.info('[MABS][GoogleLogin] ENVIANDO_A_MABS', { endpoint: '/api/login/google' });
    const resp = await apiFetch(google ? '/api/login/google' : '/api/login/cliente', {
        method: 'POST',
        body: google ? { id_token: loginData.id_token } : {
            correo: String(loginData.correo || '').trim().toLowerCase(),
            password: loginData.password,
        },
        logoutOn401: false
    }).catch((error: unknown) => {
        if (google) console.error('[MABS][GoogleLogin] ERROR_MABS', {
            status: (error as { status?: unknown })?.status ?? null,
            detalle: 'Fallo el intento HTTP hacia MABS. Revisa Network y SOLICITUD_RECIBIDA en el backend para confirmar si llego.',
        });
        throw error;
    });


    if (google) console.info('[MABS][GoogleLogin] RESPUESTA_MABS', {
        sesionEmitida: Boolean(resp.token) || String(import.meta.env.VITE_AUTH_COOKIE ?? '').toLowerCase() === 'true',
        rol: resp.usuario?.rol ?? null,
        requiereActualizacion: resp.requiereActualizacion === true,
    });
    return resp;
};

export const logout = async (): Promise<void> => {
    await apiFetch('/api/registro/logout', {
        method: 'POST',
        logoutOn401: false,
    });
};

export const getCurrentClientProfile = async (): Promise<CurrentClientProfileResponse> => {
    return apiFetch('/api/perfil/seguridad/visualizando/usuario', {
        method: 'GET',
        logoutOn401: false,
    });
};

interface RegisterClienteData {
    [key: string]: any;
}

interface RegisterClienteResponse {
    [key: string]: any;
}

export const registerCliente = async (registerData: RegisterClienteData): Promise<RegisterClienteResponse> => {
    return apiFetch('/api/registro/client', {
        method: 'POST',
        body: registerData
    });
};
