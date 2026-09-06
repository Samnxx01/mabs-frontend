import { conectarSocket } from '../socket';
import { apiFetch } from './api';
import type { User, ApiResponse } from '../../types/common';

interface LoginData {
    correo: string;
    password: string;
}

interface LoginResponse extends ApiResponse {
    msg: string;
    usuario: User;
    token: string;
    requiereActualizacion?: boolean;
}

export interface CurrentClientProfileResponse extends ApiResponse {
    ok: boolean;
    perfil: Record<string, unknown> | null;
    msg?: string;
}

export const login = async (loginData: LoginData): Promise<LoginResponse> => {
    const resp = await apiFetch('/api/login/cliente', {
        method: 'POST',
        body: {
            ...loginData,
            correo: String(loginData.correo || '').trim().toLowerCase(),
        }
    });

    // ⬇️ Si el backend devolvió token, lo guardas
    if (resp.token) {
        localStorage.setItem("token", resp.token);

        // ⬇️ SE CONECTA EL SOCKET AUTOMÁTICAMENTE
        conectarSocket();
    }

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
