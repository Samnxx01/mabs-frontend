import { autoVinculoHabilitado, suscribirEstadoAutoVinculo } from '@/app/services/autoVinculoEstado';
import { haySesion } from '@/app/services/sesionService';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';


import { getComponenteActual, getVistaConsumidoraActual, obtenerGrabados, suscribirGrabacion, suscribirConsumidor } from '@/app/services/grabadoraEndpoints';
import { obtenerEndpointsEstaticos } from '@/app/services/manifiestoEndpoints';
import vinculacionesAutomaticasService, {
  type EndpointASincronizar,
} from '@/app/services/vinculacionesAutomaticasService';

/** Evento con el que la campana de vinculaciones pide sincronizar la vista abierta ahora mismo. */
export const SINCRONIZAR_VISTA_EVENTO = 'mabs:sincronizar-vista';

const CLAVE_SESION = 'mabs_sync_endpoints_v1';
const ESPERA_MS = 2500; // tiempo sin peticiones nuevas antes de sincronizar (la vista terminó de cargar)
const REINTENTO_FALLIDOS_MS = 10 * 60_000;

interface EstadoSesion {
  /** `${vista}|${METODO} ${path}` ya resueltos (vinculados, ya registrados o inválidos). */
  ok: string[];
  /** Endpoints que fallaron y cuándo: se reintentan pasado un tiempo (p. ej. tras declarar la acción en la vista). */
  fallo: Record<string, number>;
  /** El backend rechazó la política (auto-vínculo apagado, origen o rol): no se insiste en esta sesión. */
  apagado: boolean;
  /** Tras un 401 (sesión no válida para vincular) no se envía nada automático hasta esta hora. */
  pausaHasta?: number;
}

const leerEstado = (): EstadoSesion => {
  try {
    const crudo = sessionStorage.getItem(CLAVE_SESION);
    if (crudo) return { ok: [], fallo: {}, apagado: false, ...JSON.parse(crudo) };
  } catch {
    /* sessionStorage no disponible */
  }
  return { ok: [], fallo: {}, apagado: false };
};

const guardarEstado = (estado: EstadoSesion): void => {
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(estado));
  } catch {
    /* sessionStorage no disponible */
  }
};

const clave = (vista: string, e: EndpointASincronizar): string => `${vista}|${e.method} ${e.path}`;

/**
 * Sincronización automática de endpoints por vista habilitada desde la env del backend.
 *
 * Al abrir cualquier vista —y cada vez que se graba un endpoint nuevo, p. ej. al abrir un modal— espera a que las
 * peticiones se calmen y envía de una vez al backend: lo que la grabadora vio en tiempo de ejecución MÁS lo que el
 * manifiesto estático detectó en el código de la página (incluidos los modales que todavía no se abrieron). El backend
 * aplica la política del auto-vínculo y solo vincula lo que aún no está registrado.
 */
export function useSincronizacionEndpointsVista(): void {

  const location = useLocation();

  const [autoActivo, setAutoActivo] = useState(autoVinculoHabilitado);
  const [revisionConsumidor, setRevisionConsumidor] = useState(0);
  useEffect(() => suscribirConsumidor(() => setRevisionConsumidor((value) => value + 1)), []);
  useEffect(() => suscribirEstadoAutoVinculo(setAutoActivo), []);
  const ejecutandoRef = useRef(false);

  const sincronizar = useCallback(async (manual: boolean): Promise<void> => {
    if (ejecutandoRef.current) return;
    const estado = leerEstado();
    if (!manual && !autoVinculoHabilitado()) return;
    // Vincular exige sesión: sin ella no se envía nada, y tras un 401 se espera antes de reintentar.
    if (!manual && (estado.apagado || !haySesion() || Date.now() < (estado.pausaHasta ?? 0))) return;

    const vista = getVistaConsumidoraActual();
    const componente = getComponenteActual();
    ejecutandoRef.current = true;
    try {
      const estaticos = await obtenerEndpointsEstaticos(componente);
      if (getVistaConsumidoraActual() !== vista || getComponenteActual() !== componente) return;
      const unicos = new Map<string, EndpointASincronizar>();
      for (const e of [...estaticos, ...obtenerGrabados(vista).map((g) => ({ ...g, origen: 'runtime' as const }))]) {
        // Si el mismo endpoint llegó de ambos orígenes, cuenta como visto en ejecución.
        unicos.set(`${e.method} ${e.path}`, { ...unicos.get(`${e.method} ${e.path}`), ...e });
      }

      const ahora = Date.now();
      const ok = new Set(estado.ok);
      const pendientes = [...unicos.values()].filter((e) => {
        if (manual) return true;
        const k = clave(vista, e);
        return !ok.has(k) && !(estado.fallo[k] && ahora - estado.fallo[k] < REINTENTO_FALLIDOS_MS);
      });

      if (!pendientes.length) {
        if (manual) toast.info('Esta vista ya tiene todos sus endpoints sincronizados.');
        return;
      }

      if (getVistaConsumidoraActual() !== vista || getComponenteActual() !== componente) return;
      const resultado = await vinculacionesAutomaticasService.sincronizarVista(vista, pendientes);
      for (const fila of resultado?.detalle ?? []) {
        const k = clave(vista, { method: fila.method, path: fila.apiPath });
        if (fila.estado === 'fallida') {
          estado.fallo[k] = ahora;
        } else {
          ok.add(k);
          delete estado.fallo[k];
        }
      }
      estado.ok = [...ok];
      estado.apagado = false;
      delete estado.pausaHasta;
      guardarEstado(estado);

      if (manual && resultado) {
        const partes = [
          `${resultado.vinculadas} vinculadas`,
          `${resultado.yaRegistradas} ya registradas`,
          ...(resultado.fallidas ? [`${resultado.fallidas} con error`] : []),
        ];
        const mensaje = `Vista ${resultado.vista}: ${partes.join(', ')}.`;
        if (resultado.fallidas) toast.warn(mensaje);
        else toast.success(mensaje);
      }
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : '';
      // 403: el backend no permite sincronizar (apagado, origen o rol): no se insiste en esta sesión.
      if (mensaje.includes('[403]')) {
        guardarEstado({ ...estado, apagado: true });
        if (manual) toast.warn(mensaje.replace(/^\[\d+\]\s*/, ''));
        return;
      }
      if (mensaje.includes('[401]')) guardarEstado({ ...estado, pausaHasta: Date.now() + REINTENTO_FALLIDOS_MS });
      if (manual) {
        toast.error(mensaje.replace(/^\[\d+\]\s*/, '') || 'No se pudo sincronizar la vista.');
      }
    } finally {
      ejecutandoRef.current = false;
    }
  }, []);

  // Automática: al abrir la vista y cada vez que se graba un endpoint nuevo en ella.
  useEffect(() => {
    if (!autoActivo) return undefined;
    let temporizador: ReturnType<typeof setTimeout> | null = null;
    const programar = (): void => {
      if (temporizador) clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        temporizador = null;
        void sincronizar(false);
      }, ESPERA_MS);
    };

    const desuscribir = suscribirGrabacion((vistaGrabada) => {
      if (vistaGrabada === getVistaConsumidoraActual()) programar();
    });
    programar();
    return () => {
      if (temporizador) clearTimeout(temporizador);
      desuscribir();
    };
  }, [autoActivo, location.pathname, revisionConsumidor, sincronizar]);

  // Manual: botón "Sincronizar esta vista" de la campana.
  useEffect(() => {
    if (!autoActivo) return undefined;
    const alPedir = (): void => { void sincronizar(true); };
    window.addEventListener(SINCRONIZAR_VISTA_EVENTO, alPedir);
    return () => window.removeEventListener(SINCRONIZAR_VISTA_EVENTO, alPedir);
  }, [autoActivo, sincronizar]);
}
