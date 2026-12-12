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
    usuario?: User;
    ok: boolean;
    perfil: Record<string, unknown> | null;
    msg?: string;
}

export type LoginCredentials = (LoginData | { id_token: string }) & { turnstileToken?: string };

export const login = async (loginData: LoginCredentials): Promise<LoginResponse> => {
    const google = 'id_token' in loginData;
    const resp = await apiFetch(google ? '/api/login/google' : '/api/login/cliente', {
        method: 'POST',
        body: google ? { id_token: loginData.id_token, turnstileToken: loginData.turnstileToken } : {
            correo: String(loginData.correo || '').trim().toLowerCase(),
            password: loginData.password,
            turnstileToken: loginData.turnstileToken,
        },
        logoutOn401: false
    });


    return resp;
};

export const logout = async (): Promise<void> => {
    await apiFetch('/api/registro/logout', {
        method: 'POST',
        useAuth: false,
        logoutOn401: false,
    });
};

export const getCurrentSession = async (): Promise<CurrentClientProfileResponse> => {
    return apiFetch('/api/registro/sesion/actual', {
        method: 'GET',
        logoutOn401: false,
        useAuth: true,
        proposito: 'sesion',
    });
};

/** Compatibilidad para consumidores anteriores; ya no consulta el formulario Perfil. */
export const getCurrentClientProfile = getCurrentSession;

interface RegisterClienteData {
    [key: string]: unknown;
}

interface RegisterClienteResponse {
    [key: string]: unknown;
}

export const registerCliente = async (registerData: RegisterClienteData): Promise<RegisterClienteResponse> => {
    return apiFetch('/api/registro/client', {
        method: 'POST',
        body: registerData
    });
};
