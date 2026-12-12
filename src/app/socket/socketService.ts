import { io, Socket } from "socket.io-client";
import { observarDatosRealtime } from "@/app/realtime/dataRealtime";
import { observarEventosDominio } from "@/app/realtime/eventosDominioRealtime";
import { AUTH_COOKIE_MODE, getAuthToken } from '@/app/services/sesionService';

export const SOCKET_INSTANCE_CREATED_EVENT = "mabs:socket-instance-created";

// Global socket instance
let socket: Socket | null = null;

export const resolverSocketUrl = (): string => {
    const explicitSocketUrl = String(import.meta.env.VITE_SOCKET_URL || '').trim();
    if (explicitSocketUrl) return explicitSocketUrl.replace(/\/$/, '');

    // En desarrollo la API usa el backend local directamente. Conectarse al
    // origen de Vite (5173) obliga a depender del proxy para el upgrade WS y
    // puede dejar Socket.IO funcionando solamente por polling.
    if (import.meta.env.DEV) {
        const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
        return `${protocol}//${window.location.hostname}:8080`;
    }

    const apiBaseUrl = String(
        import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || ''
    ).trim();
    if (!apiBaseUrl) return window.location.origin;
    return apiBaseUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
};

// Conectar socket
export const conectarSocket = (): Socket | null => {
    const token = getAuthToken();
    const SOCKET_URL = resolverSocketUrl();

    if (!token) {
        return null;
    }

    // Una sola instancia global durante toda la sesión autenticada.
    // Evita sockets duplicados cuando varios módulos se montan al mismo tiempo.
    if (socket) {
        if (!socket.connected) socket.connect();
        return socket;
    }

    const s: Socket = io(SOCKET_URL, {
        auth: { token },
        // Modo cookie: el token no se envía; el navegador adjunta la cookie HttpOnly en el handshake.
        withCredentials: AUTH_COOKIE_MODE,
        transports: ["websocket", "polling"],
        path: "/socket.io",
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 10_000,
        timeout: 20_000,
    });

    observarDatosRealtime(s);
    observarEventosDominio(s);

    // Si el SERVIDOR corta (p. ej. cambió el rol), socket.io no reintenta solo. Se reintenta unas pocas veces: con la
    // sesión revocada el servidor vuelve a rechazar y se abandona, sin bucle.
    let cortesSeguidos = 0;
    let ultimaConexion = 0;
    s.on('connect', () => { ultimaConexion = Date.now(); });
    s.on('disconnect', (motivo: string) => {
        if (motivo !== 'io server disconnect') return;
        if (ultimaConexion && Date.now() - ultimaConexion > 30_000) cortesSeguidos = 0;
        cortesSeguidos += 1;
        if (cortesSeguidos <= 3) setTimeout(() => { if (socket === s && !s.connected) s.connect(); }, 2_000 * cortesSeguidos);
    });

    socket = s;
    window.dispatchEvent(new CustomEvent<Socket>(SOCKET_INSTANCE_CREATED_EVENT, { detail: s }));

    return s;
};

// Desconectar
export const desconectadoUsu = (): void => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

// Obtener socket
export const getSocket = (): Socket | null => socket;

export const reconectarSocket = (): Socket | null => {
    const currentSocket = socket ?? conectarSocket();
    if (currentSocket && !currentSocket.connected) currentSocket.connect();
    return currentSocket;
};

// Emitir evento
export const emitSocketEvent = (event: string, data?: unknown): void => {
    if (socket?.connected) {
        socket.emit(event, data);
    }
};

// Escuchar evento
export const onSocketEvent = <T = unknown>(
    event: string,
    callback: (data: T) => void
): void => {
    if (!socket) {
        return;
    }

    socket.on(event, callback);
};

// Remover listeners
export const offSocketEvent = <T = unknown>(
    event: string,
    callback?: (data: T) => void
): void => {
    if (!socket) return;

    if (callback) socket.off(event, callback);
    else socket.off(event);
};
