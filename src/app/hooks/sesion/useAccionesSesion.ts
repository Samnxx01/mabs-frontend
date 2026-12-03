/**
 * Inicio y cierre de sesión, movidos tal cual desde AuthProvider (§ Componentes sin lógica).
 * El orden de las escrituras importa: usuario antes que token, y el cierre local se completa siempre.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import * as authService from '@/app/services/authService';
import { conectarSocket, desconectadoUsu } from '@/app/socket';
import { clearSessionCaches } from '@/app/services/routeService';
import { clearHybridSpaPath } from '@/app/services/api';
import {
    clearCarritoIdPagoPersistido,
    clearCheckoutFacturacionHandoff,
    clearDatosFacturacionInvitado,
} from '@/app/utils/checkoutSessionCache';
import { AUTH_COOKIE_MODE, TOKEN_CENTINELA, getAuthToken, guardarSesion, limpiarSesion } from '@/app/services/sesionService';
import { notifyAuthChanged } from '@/app/services/sesion/eventosSesion';
import { borrarUsuarioSesion, guardarUsuarioSesion } from '@/app/services/sesion/usuarioSesionStorage';
import type { User } from '@/types/common';

export type LoginCredentials = authService.LoginCredentials;

export interface LoginResponse {
    msg: string;
    usuario: User;
    token: string;
    requiereActualizacion?: boolean;
}

type Destino = {
    sessionEpoch: MutableRefObject<number>;
    perfilUltimaConsulta: MutableRefObject<number>;
    setToken: Dispatch<SetStateAction<string | null>>;
    setUser: Dispatch<SetStateAction<User | null>>;
};

/** No usa estado propio: devuelve `login` y `logout` ligados a la sesión del proveedor. */
export function useAccionesSesion({ sessionEpoch, perfilUltimaConsulta, setToken, setUser }: Destino) {
    // --- NUEVA FUNCIÓN DE LOGIN UNIFICADA ---
    const login = async (credentials: LoginCredentials): Promise<LoginResponse> => {
        sessionEpoch.current += 1;
        try {
            // 1. Llamamos a la ÚNICA función del servicio
            const response = await authService.login(credentials) as LoginResponse;

            // 2. Si la API devuelve el token y el usuario...
            // En modo cookie el backend no devuelve el token (queda en la cookie HttpOnly): basta con el usuario.
            const tokenSesion = response.token || (AUTH_COOKIE_MODE ? TOKEN_CENTINELA : '');
            if (tokenSesion && response.usuario) {

                // 3. Normalizamos el 'rol' para que el resto de la app (como routeService)
                //    pueda leer 'role' (inglés) de forma consistente.
                const userToSave: User = {
                    ...response.usuario,
                    role: response.usuario.rol // Creamos 'role' a partir de 'rol'
                };

                // 4. Guardamos todo en localStorage y en el estado
                guardarUsuarioSesion(userToSave);
                // El token se escribe al final: las otras pestañas nunca observan token sin usuario.
                guardarSesion(response.token);
                clearSessionCaches();
                clearHybridSpaPath();
                desconectadoUsu();
                conectarSocket();
                setToken(tokenSesion);
                setUser(userToSave);
                // El token ya está persistido: registra inmediatamente esta sesión
                // en Socket.IO para que presencia la reporte como "En línea".
                if (typeof window !== 'undefined') {
                    notifyAuthChanged('LOGIN');
                }

                // 5. Devolvemos la respuesta completa al componente Login
                return response;
            }
            return response;
        } catch (error) {
            console.error("Error en login (AuthProvider):", error);
            throw error; // Lanzamos el error para que Login.jsx lo atrape
        }
    };

    const logout = async (): Promise<void> => {
        sessionEpoch.current += 1;
        try {
            if (getAuthToken()) {
                await authService.logout();
            }
        } catch (error) {
            // El cierre local siempre debe completarse aunque el backend no responda.
            console.warn('No se pudo registrar el cierre de sesión en el backend:', error);
        } finally {
            clearHybridSpaPath();
            limpiarSesion();
            borrarUsuarioSesion();
            clearSessionCaches();
            // El tercero y el carrito de pago de esta sesión no deben verse en la vista pública.
            clearCheckoutFacturacionHandoff();
            clearDatosFacturacionInvitado();
            clearCarritoIdPagoPersistido();
            perfilUltimaConsulta.current = 0;
            setToken(null);
            setUser(null);
            if (typeof window !== 'undefined') {
                notifyAuthChanged('LOGOUT');
            }
        }
    };

    return { login, logout };
}
