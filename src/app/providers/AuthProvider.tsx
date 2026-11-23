import { createContext, useCallback, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import * as authService from '../services/authService';
import { conectarSocket, desconectadoUsu, getSocket } from '../socket';
import { clearSessionCaches } from '../services/routeService';
import { clearHybridSpaPath } from '../services/api';
import type { User } from '../../types/common';
import {
    clearCarritoIdPagoPersistido,
    clearCheckoutFacturacionHandoff,
    clearDatosFacturacionInvitado,
} from '@/app/utils/checkoutSessionCache';
import { AUTH_COOKIE_MODE, TOKEN_CENTINELA, getAuthToken, guardarSesion, limpiarSesion } from '@/app/services/sesionService';

// Interfaces para los tipos de datos
type LoginCredentials = authService.LoginCredentials;

interface LoginResponse {
    msg: string;
    usuario: User;
    token: string;
    requiereActualizacion?: boolean;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    login: (credentials: LoginCredentials) => Promise<LoginResponse>;
    logout: () => Promise<void>;
    refreshUserProfile: () => Promise<void>;
    syncClientProfile: (profile: SessionClientProfile | null | undefined) => void;
    loading: boolean;
}

interface SessionClientProfile {
    _id?: unknown;
    iud?: unknown;
    nombre_cliente?: unknown;
    nombre?: unknown;
    apellido?: unknown;
    documentoIntentidad?: unknown;
    cc?: unknown;
    telefono?: unknown;
}

interface AuthProviderProps {
    children: ReactNode;
}

// 1. Crear el Contexto
const AuthContext = createContext<AuthContextType | null>(null);

const AUTH_CHANNEL_NAME = 'mabs-auth-session';
/** Mínimo entre revalidaciones automáticas de la sesión (foco, visibilidad, cambio de usuario). */
const PERFIL_REVALIDACION_MIN_MS = 60_000;

const notifyAuthChanged = (type: 'LOGIN' | 'LOGOUT'): void => {
    window.dispatchEvent(new CustomEvent('mabs-auth-changed', { detail: { type } }));
    if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
        channel.postMessage({ type, at: Date.now() });
        channel.close();
    }
};

const textValue = (value: unknown): string => String(value ?? '').trim();

const mergeClientProfileIntoUser = (currentUser: User, profile: SessionClientProfile): User => {
    const nombre = textValue(profile.nombre_cliente || profile.nombre);
    const apellido = textValue(profile.apellido);
    const nombreCompleto = [nombre, apellido].filter(Boolean).join(' ');
    const perfilId = textValue(profile.iud || profile._id);
    const documento = textValue(profile.documentoIntentidad || profile.cc);
    const telefono = textValue(profile.telefono);

    return {
        ...currentUser,
        nombre: nombre || currentUser.nombre,
        apellido: apellido || currentUser.apellido,
        telefono: telefono || currentUser.telefono,
        perfil: {
            ...(currentUser.perfil || {}),
            id: perfilId || currentUser.perfil?.id || null,
            tipo: currentUser.perfil?.tipo || 'CLIENTE',
            nombre: nombre || currentUser.perfil?.nombre || null,
            nombre_cliente: nombre || currentUser.perfil?.nombre_cliente || null,
            apellido: apellido || currentUser.perfil?.apellido || null,
            nombreCompleto: nombreCompleto || currentUser.perfil?.nombreCompleto || null,
            cc: documento || currentUser.perfil?.cc || null,
            telefono: telefono || currentUser.perfil?.telefono || null,
        },
    };
};

// 2. Crear el Proveedor (Provider)
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const sessionEpoch = useRef(0);
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(() => getAuthToken());
    const [loading, setLoading] = useState<boolean>(true);

    const syncClientProfile = useCallback((profile: SessionClientProfile | null | undefined): void => {
        if (!profile) return;
        setUser((currentUser) => {
            if (!currentUser) return currentUser;
            const nextUser = mergeClientProfileIntoUser(currentUser, profile);
            localStorage.setItem('user', JSON.stringify(nextUser));
            return nextUser;
        });
    }, []);

    const perfilInflight = useRef<Promise<void> | null>(null);
    const perfilUltimaConsulta = useRef(0);

    const consultarPerfilUsuario = useCallback(async (): Promise<void> => {
        if (!String(getAuthToken() || '').trim()) return;
        const epoch = sessionEpoch.current;
        try {
            const response = await authService.getCurrentSession();
            if (epoch !== sessionEpoch.current) return;
            if (response.usuario) {
                const usuario = { ...response.usuario, role: response.usuario.rol };
                const anterior = localStorage.getItem('user');
                if (anterior !== JSON.stringify(usuario)) clearSessionCaches();
                localStorage.setItem('user', JSON.stringify(usuario));
                setUser(usuario);
            }
            if (response?.ok && response.perfil) {
                syncClientProfile(response.perfil as SessionClientProfile);
            }
            // Estado del check "usuario principal (padre)" de esta sesión (viene del servidor, no del login).
            const sesion = (response as { sesion?: { usuarioPrincipalRol?: boolean; hayPrincipalEnMiRol?: boolean; herenciaTenantCancelada?: boolean } } | null)?.sesion;
            if (sesion) {
                // Si la herencia del tenant se canceló (o se restituyó) desde la última vez, el menú y las rutas ya
                // cargados quedan desactualizados: se guarda el nuevo estado y se recarga una sola vez.
                const guardada = (() => {
                    try { return JSON.parse(localStorage.getItem('user') || 'null')?.herenciaTenantCancelada === true; } catch { return false; }
                })();
                const cancelada = sesion.herenciaTenantCancelada === true;
                if (guardada !== cancelada) {
                    try {
                        const actualStorage = JSON.parse(localStorage.getItem('user') || 'null');
                        if (actualStorage) {
                            localStorage.setItem('user', JSON.stringify({ ...actualStorage, herenciaTenantCancelada: cancelada }));
                        }
                    } catch { /* sin storage no hay nada que sincronizar */ }
                    // Candado: una sola recarga por cambio de estado, aunque el storage no se pueda escribir.
                    let yaRecargado = true;
                    try {
                        yaRecargado = sessionStorage.getItem('mabs_recarga_herencia') === String(cancelada);
                        if (!yaRecargado) sessionStorage.setItem('mabs_recarga_herencia', String(cancelada));
                    } catch { /* sin sessionStorage no se recarga para evitar un ciclo */ }
                    if (!yaRecargado) {
                        window.location.reload();
                        return;
                    }
                }
                setUser((actual) => {
                    if (!actual) return actual;
                    const siguiente = {
                        ...actual,
                        usuarioPrincipalRol: sesion.usuarioPrincipalRol === true,
                        hayPrincipalEnMiRol: sesion.hayPrincipalEnMiRol === true,
                        herenciaTenantCancelada: cancelada,
                    };
                    localStorage.setItem('user', JSON.stringify(siguiente));
                    return siguiente;
                });
            }
        } catch (errorSesion) {
            if (epoch !== sessionEpoch.current) return;
            const status = (errorSesion as { status?: number })?.status;
            if (status === 401 || (errorSesion instanceof Error && errorSesion.message.startsWith('[401]'))) {
                sessionEpoch.current += 1;
                limpiarSesion();
                localStorage.removeItem('user');
                clearSessionCaches();
                clearHybridSpaPath();
                desconectadoUsu();
                setToken(null);
                setUser(null);
                notifyAuthChanged('LOGOUT');
            }
            // El perfil complementa la sesión; una falla de consulta no invalida el JWT.
        }
    }, [syncClientProfile]);

    // Una sola consulta a la vez y, salvo `forzar`, no más de una cada 60 s (foco/visibilidad no deben saturar).
    const refreshUserProfile = useCallback((forzar = false): Promise<void> => {
        if (perfilInflight.current) return perfilInflight.current;
        if (!forzar && Date.now() - perfilUltimaConsulta.current < PERFIL_REVALIDACION_MIN_MS) return Promise.resolve();
        perfilUltimaConsulta.current = Date.now();
        const promesa = consultarPerfilUsuario().finally(() => { perfilInflight.current = null; });
        perfilInflight.current = promesa;
        return promesa;
    }, [consultarPerfilUsuario]);

    // La cookie se valida antes de mostrar la identidad guardada.
    useEffect(() => {
        if (!getAuthToken()) {
            localStorage.removeItem('user');
            setToken(null);
            setLoading(false);
            return;
        }
        void refreshUserProfile().finally(() => {
            if (getAuthToken() && !getSocket()) conectarSocket();
            setLoading(false);
        });
    }, [refreshUserProfile]);

    useEffect(() => {
        if (loading || !token || !user) return;
        void refreshUserProfile();
    }, [loading, token, user?._id, user?.id, user?.iud, refreshUserProfile]);

    useEffect(() => {
        const revalidar = (): void => {
            if (document.visibilityState === 'visible' && getAuthToken()) void refreshUserProfile();
        };
        window.addEventListener('focus', revalidar);
        document.addEventListener('visibilitychange', revalidar);
        return () => {
            window.removeEventListener('focus', revalidar);
            document.removeEventListener('visibilitychange', revalidar);
        };
    }, [refreshUserProfile]);

    // Sincroniza login/logout con pestañas y vistas públicas abiertas, sin recargar.
    useEffect(() => {
        const syncFromStorage = (): void => {
            const nextToken = String(getAuthToken() || '').trim() || null;
            const rawUser = localStorage.getItem('user');
            let nextUser: User | null = null;

            if (nextToken && rawUser) {
                try {
                    nextUser = JSON.parse(rawUser) as User;
                } catch {
                    localStorage.removeItem('user');
                }
            }

            sessionEpoch.current += 1;
            setToken(nextToken);
            setUser(nextToken ? nextUser : null);
            clearSessionCaches();
            if (nextToken && nextUser) {
                desconectadoUsu();
                conectarSocket();
            } else {
                desconectadoUsu();
            }
        };

        const onStorage = (event: StorageEvent): void => {
            if (event.key === 'token' || event.key === 'mabs_sesion' || event.key === 'user' || event.key === null) syncFromStorage();
        };
        const onLocalAuth = (): void => syncFromStorage();
        const channel = 'BroadcastChannel' in window ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;
        if (channel) channel.onmessage = syncFromStorage;

        window.addEventListener('storage', onStorage);
        window.addEventListener('mabs-auth-changed', onLocalAuth);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('mabs-auth-changed', onLocalAuth);
            channel?.close();
        };
    }, []);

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
                localStorage.setItem('user', JSON.stringify(userToSave));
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
            localStorage.removeItem("user");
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

    // 3. Valor que se pasa a los componentes hijos
    const value: AuthContextType = {
        user,
        token,
        isAuthenticated: !!token && !!user,
        loading,
        login, // <-- La nueva función
        logout,
        // Quien la llama explícitamente (p. ej. tras editar el perfil) siempre obtiene datos frescos.
        refreshUserProfile: () => refreshUserProfile(true),
        syncClientProfile,
        // Ya no existen loginAdmin ni loginClient
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// 4. Hook personalizado para consumir el contexto
export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe ser usado dentro de un AuthProvider');
    }
    return context;
};
