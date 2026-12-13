import { useState, useEffect, useCallback, useRef } from 'react';
import { useAltaUsuarioTenant } from '@/app/hooks/acceso/useAltaUsuarioTenant';
import { useAuth } from '@/app/providers/AuthProvider';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import {
    getJerarquiaUsuarios,
    invalidarCacheJerarquiaUsuarios,
    createUsuarioGlobal,
    createUsuarioCorporativo,
    createUsuarioSuperAdmin,
    sincronizarCanReferir,
    sincronizarCanReferirTodos,
} from '../services/tenantUsuariosService';
import type {
    JerarquiaResponse,
    CreateUsuarioGlobalData,
    CreateUsuarioCorporativoData,
    CreateUsuarioSuperAdminData,
    SincronizarCanReferirData,
} from '../services/tenantUsuariosService';

export const useTenantUsuarios = () => {
    const { token, user } = useAuth();
    const scopeKey = JSON.stringify([user?._id, user?.auth?.tenantScope, Boolean(token)]);
    // El ámbito es un objeto nuevo por sesión; se renueva durante el render al comparar con la clave previa (sin escribir refs).
    const [ambito, setAmbito] = useState({ key: scopeKey });
    let scope = ambito;
    if (ambito.key !== scopeKey) { scope = { key: scopeKey }; setAmbito(scope); }
    const contexto = useRef(scope), activo = useRef(false), lectura = useRef(0);
    const [datosScope, setDatosScope] = useState<object | null>(null);
    // El ámbito vigente se sincroniza antes que el resto de efectos (se declara primero).
    useEffect(() => { contexto.current = scope; });
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    useEffect(() => { activo.current = true; const lecturaCierre = lectura; return () => { activo.current = false; ++lecturaCierre.current; }; }, []);

    // --- Estados de JERARQUÍA ---
    const [jerarquia, setJerarquia] = useState<JerarquiaResponse | null>(null);
    const [loadingJerarquia, setLoadingJerarquia] = useState(true);
    const [errorJerarquia, setErrorJerarquia] = useState<Error | null>(null);

    // --- Estados de CREAR usuario global ---

    // --- Estados de CREAR usuario corporativo ---

    // --- Estados de CREAR usuario SuperAdmin ---

    // --- Estados de SINCRONIZAR canReferir ---
    const [isSincronizandoCanReferir, setIsSincronizandoCanReferir] = useState(false);
    const [errorSincronizarCanReferir, setErrorSincronizarCanReferir] = useState<Error | null>(null);

    // --- Estados de SINCRONIZAR canReferir GLOBAL ---
    const [isSincronizandoGlobalCanReferir, setIsSincronizandoGlobalCanReferir] = useState(false);
    const [errorSincronizarGlobalCanReferir, setErrorSincronizarGlobalCanReferir] = useState<Error | null>(null);

    // --- LÓGICA DE CARGA DE JERARQUÍA ---
    // Al cambiar de ámbito o de token se descarta la jerarquía y se marca la carga durante el render.
    const [entradas, setEntradas] = useState({ token, scope });
    if (entradas.token !== token || entradas.scope !== scope) {
        setEntradas({ token, scope });
        setJerarquia(null);
        setLoadingJerarquia(true);
        setErrorJerarquia(null);
    }

    /** Pide la jerarquía sin marcar la carga. */
    const leerJerarquia = useCallback((): Promise<void> => {
        if (!activo.current || contexto.current !== scope) return Promise.resolve();
        const secuencia = ++lectura.current;
        const vigente = () => activo.current && contexto.current === scope && secuencia === lectura.current;
        return getJerarquiaUsuarios({ useAuth: Boolean(token), forceRefresh: true })
            .then((data) => {
                if (vigente()) { setDatosScope(scope); setJerarquia(data); }
            })
            .catch((err: unknown) => {
                if (!vigente()) return;
                const errorHttp = err as { status?: number; response?: { status?: number } } | null; // El error de la API puede traer el status directo o en response.
                const status = errorHttp?.status ?? errorHttp?.response?.status ?? null;
                if (status === 401) {
                    setJerarquia(null);
                } else {
                    setErrorJerarquia(err as Error);
                }
            })
            .finally(() => {
                if (vigente()) setLoadingJerarquia(false);
            });
    }, [token, scope]);

    const fetchJerarquia = useCallback(async () => {
        if (!activo.current || contexto.current !== scope) return;
        setLoadingJerarquia(true);
        setErrorJerarquia(null);
        await leerJerarquia();
    }, [scope, leerJerarquia]);

    useEffect(() => {
        invalidarCacheJerarquiaUsuarios();
        void leerJerarquia();
    }, [leerJerarquia]);

    useGobernanzaRealtime(async (evento) => {
        const scopes = new Set(evento?.scopes || []);
        if (!scopes.has('usuariosTenant') && !scopes.has('jerarquiaUsuarios')) return;
        // Refresco silencioso: conserva ruta, modales y estado de la SPA.
        await fetchJerarquia();
    });

    // --- LÓGICA DE CREAR USUARIO GLOBAL ---
    const global = useAltaUsuarioTenant<CreateUsuarioGlobalData>({ crear: createUsuarioGlobal, scopeKey, despues: fetchJerarquia, mensaje: 'Usuario TenantGlobal creado correctamente.' });
    const corporativo = useAltaUsuarioTenant<CreateUsuarioCorporativoData>({ crear: createUsuarioCorporativo, scopeKey, despues: fetchJerarquia, mensaje: 'Usuario TenantCorporativo creado correctamente.' });
    const superadmin = useAltaUsuarioTenant<CreateUsuarioSuperAdminData>({ crear: data => createUsuarioSuperAdmin(data, { useAuth: Boolean(token) }), scopeKey, despues: fetchJerarquia, mensaje: 'Usuario SuperAdmin creado correctamente.' });
    const { ejecutar: crearUsuarioGlobal, cargando: isCreatingGlobal, error: errorCrearGlobal } = global;
    const { ejecutar: crearUsuarioCorporativo, cargando: isCreatingCorp, error: errorCrearCorp } = corporativo;
    const { ejecutar: crearUsuarioSuperAdmin, cargando: isCreatingSuperAdmin, error: errorCrearSuperAdmin } = superadmin;

    const sincronizarCanReferirUsuarios = async (data: SincronizarCanReferirData) => {
        try {
            setIsSincronizandoCanReferir(true);
            setErrorSincronizarCanReferir(null);
            const result = await sincronizarCanReferir(data);
            await fetchJerarquia();
            return result;
        } catch (err) {
            setErrorSincronizarCanReferir(err as Error);
            throw err;
        } finally {
            setIsSincronizandoCanReferir(false);
        }
    };

    // --- LÓGICA DE SINCRONIZAR canReferir GLOBAL (todos los tenants) ---
    const sincronizarGlobalCanReferirUsuarios = async (canReferir: boolean) => {
        try {
            setIsSincronizandoGlobalCanReferir(true);
            setErrorSincronizarGlobalCanReferir(null);
            const result = await sincronizarCanReferirTodos(canReferir);
            await fetchJerarquia();
            return result;
        } catch (err) {
            setErrorSincronizarGlobalCanReferir(err as Error);
            throw err;
        } finally {
            setIsSincronizandoGlobalCanReferir(false);
        }
    };

    return {
        jerarquia: datosScope === scope ? jerarquia : null,
        loadingJerarquia,
        errorJerarquia,
        refetch: fetchJerarquia,

        isCreatingGlobal,
        errorCrearGlobal,
        crearUsuarioGlobal,

        isCreatingCorp,
        errorCrearCorp,
        crearUsuarioCorporativo,

        isCreatingSuperAdmin,
        errorCrearSuperAdmin,
        crearUsuarioSuperAdmin,

        isSincronizandoCanReferir,
        errorSincronizarCanReferir,
        sincronizarCanReferirUsuarios,

        isSincronizandoGlobalCanReferir,
        errorSincronizarGlobalCanReferir,
        sincronizarGlobalCanReferirUsuarios,
    };
};
