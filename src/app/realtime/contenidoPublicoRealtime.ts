import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { resolverSocketUrl } from '@/app/socket/socketService';
import { EVENTOS_DOMINIO } from './eventosDominioRealtime';
import { API_CONSUMOS_BROWSER_EVENT, API_CONSUMOS_SOCKET_EVENT, CAPTCHA_BROWSER_EVENT, CAPTCHA_SOCKET_EVENT, DOMINIOS_BROWSER_EVENT, DOMINIOS_SOCKET_EVENT } from './dataRealtime';

/** Evento de ventana que repite los avisos del canal público del servidor. */
export const CONTENIDO_PUBLICO_EVENT = 'mabs:contenido-publico-actualizado';

const NAMESPACE_PUBLICO = '/publico';
const EVENTO_SERVIDOR = 'contenido-publico-actualizado';
const DEBOUNCE_MS = 150;

let socketPublico: Socket | null = null;

/**
 * Conecta (una sola vez) al canal público del servidor. No requiere sesión: así los visitantes reciben
 * los cambios del admin sin recargar. El canal solo trae el nombre del recurso que cambió, nunca datos.
 * Devuelve la función para cerrar la conexión.
 */
export const iniciarContenidoPublicoRealtime = (): (() => void) => {
  if (!socketPublico) {
    const s = io(`${resolverSocketUrl()}${NAMESPACE_PUBLICO}`, {
      transports: ['websocket', 'polling'],
      path: '/socket.io',
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 15_000,
    });
    const refrescarRutas = (): void => {
      window.dispatchEvent(new CustomEvent('mabs:gobernanza-invalidada', {
        detail: { scopes: ['vistas'] },
      }));
    };
    s.on('gobernanza:invalidada', refrescarRutas);
    // Visitantes sin sesión: el backend también publica aquí la invalidación de dominios y consumos de API.
    s.on(DOMINIOS_SOCKET_EVENT, (evento: unknown) => window.dispatchEvent(new CustomEvent(DOMINIOS_BROWSER_EVENT, { detail: evento })));
    s.on(API_CONSUMOS_SOCKET_EVENT, (evento: unknown) => window.dispatchEvent(new CustomEvent(API_CONSUMOS_BROWSER_EVENT, { detail: evento })));
    s.on(CAPTCHA_SOCKET_EVENT, () => window.dispatchEvent(new CustomEvent(CAPTCHA_BROWSER_EVENT)));
    // Catálogos de perfil que el registro público consulta (nacionalidades y tipos de documento).
    s.on(EVENTOS_DOMINIO.catalogosPerfil.socket, (evento: unknown) => window.dispatchEvent(new CustomEvent(EVENTOS_DOMINIO.catalogosPerfil.browser, { detail: evento })));
    // Reconsultar al conectar tambien recupera cambios ocurridos sin conexion.
    s.on('connect', refrescarRutas);
    s.on(EVENTO_SERVIDOR, (payload: { recurso?: string }) => {
      const recurso = String(payload?.recurso || '').trim();
      if (!recurso) return;
      window.dispatchEvent(new CustomEvent(CONTENIDO_PUBLICO_EVENT, { detail: { recurso } }));
    });
    socketPublico = s;
  }

  return () => {
    socketPublico?.disconnect();
    socketPublico = null;
  };
};

/**
 * Ejecuta `alCambiar` (sin avisos al usuario) cada vez que el admin modifica el `recurso` indicado.
 * Se usa para volver a pedir en silencio el contenido público correspondiente.
 */
export const useContenidoPublicoEnVivo = (recurso: string, alCambiar: () => void): void => {
  const alCambiarRef = useRef(alCambiar);
  useEffect(() => { alCambiarRef.current = alCambiar; }); // refleja la última versión sin escribir el ref durante el render

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = (evento: Event): void => {
      const cambiado = (evento as CustomEvent<{ recurso?: string }>).detail?.recurso;
      if (cambiado !== recurso) return;
      // Varios guardados seguidos se agrupan en una sola recarga.
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; alCambiarRef.current(); }, DEBOUNCE_MS);
    };
    window.addEventListener(CONTENIDO_PUBLICO_EVENT, handler);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(CONTENIDO_PUBLICO_EVENT, handler);
    };
  }, [recurso]);
};
