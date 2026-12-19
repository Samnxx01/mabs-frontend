import { limpiarCachesGobernanza } from '@/app/services/gobernanza/support/cacheSesion';
import { useLayoutEffect, createContext, useContext, useState, useRef, ReactNode } from 'react';
import type { User } from '../../types/common';
import { getAuthToken } from '@/app/services/sesionService';
import type { SessionClientProfile } from '@/app/services/sesion/perfilClienteSesion';
import { useAccionesSesion, type LoginCredentials, type LoginResponse } from '@/app/hooks/sesion/useAccionesSesion';
import { usePerfilSesion } from '@/app/hooks/sesion/usePerfilSesion';
import { useRevalidacionAlVolver } from '@/app/hooks/sesion/useRevalidacionAlVolver';
import { useSincronizacionSesion } from '@/app/hooks/sesion/useSincronizacionSesion';
import { useValidacionInicialSesion } from '@/app/hooks/sesion/useValidacionInicialSesion';

// Interfaces para los tipos de datos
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

interface AuthProviderProps {
    children: ReactNode;
}

// 1. Crear el Contexto
const AuthContext = createContext<AuthContextType | null>(null);

// 2. Crear el Proveedor (Provider)
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const sessionEpoch = useRef(0);
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(() => getAuthToken());
    const [loading, setLoading] = useState<boolean>(true);

    const scope = user?.auth?.tenantScope;
    useLayoutEffect(() => {
        limpiarCachesGobernanza();
    }, [token, user?._id, user?.iud, user?.id, user?.rol, scope?.tenantSuperAdminId,
        scope?.tenantGlobalId, scope?.tenantCorporativoId, scope?.corporativoAsociadoId, scope?.rol?.id]);

    const { syncClientProfile, refreshUserProfile, perfilUltimaConsulta } = usePerfilSesion({ sessionEpoch, setToken, setUser });

    // Validación inicial y revalidación al cambiar de usuario.
    useValidacionInicialSesion({ loading, token, user, setToken, setLoading, refreshUserProfile });

    useRevalidacionAlVolver(refreshUserProfile);

    // Sincroniza login/logout con pestañas y vistas públicas abiertas, sin recargar.
    useSincronizacionSesion({ sessionEpoch, setToken, setUser });

    const { login, logout } = useAccionesSesion({ sessionEpoch, perfilUltimaConsulta, setToken, setUser });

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
