import { useCallback, useEffect, useRef, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { getSocket } from '@/app/socket/socketService';
import formularioBloqueoService, {
  FORMULARIO_BLOQUEO_EVENTO,
  type FormularioBloqueo,
} from '@/app/services/formularioBloqueoService';

const LATIDO_MS = 15_000;

export interface EstadoBloqueoFormulario {
  /** Todavía no se sabe quién tiene el formulario (primera consulta en curso). */
  cargando: boolean;
  /** Otro usuario lo tiene abierto: este formulario debe verse bloqueado. */
  bloqueado: boolean;
  /** Tenía el bloqueo y lo perdió (lo desbloquearon o venció): debe reabrirse. */
  perdido: boolean;
  /** Quién lo tiene bloqueado (si lo sabemos). */
  bloqueo: FormularioBloqueo | null;
  /** El formulario no debe aceptar edición ni guardado. */
  soloLectura: boolean;
  reintentar: () => void;
}

/**
 * Mientras el formulario `recurso/registroId` está abierto (`activo`), lo bloquea para el resto de usuarios y lo
 * mantiene con latidos. Si otro usuario ya lo tiene, queda `bloqueado` con sus datos. Se libera al cerrar.
 * Si el servidor de bloqueos no responde no se impide trabajar (el guardado igual lo valida el backend).
 */
export function useBloqueoFormulario(recurso: string, registroId: string | null | undefined, activo: boolean): EstadoBloqueoFormulario {
  const [estado, setEstado] = useState<Pick<EstadoBloqueoFormulario, 'cargando' | 'bloqueado' | 'perdido' | 'bloqueo'>>({
    cargando: false,
    bloqueado: false,
    perdido: false,
    bloqueo: null,
  });
  const propioRef = useRef(false);
  const [intento, setIntento] = useState(0);
  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  // Al montar y al cambiar de formulario (o reintentar) el estado se reinicia durante el render; el efecto lleva el ciclo de vida.
  useAjustarAlCambiar([recurso, registroId, activo, intento], () => {
    const consultando = activo && Boolean(String(registroId ?? '').trim());
    setEstado({ cargando: consultando, bloqueado: false, perdido: false, bloqueo: null });
  }, { incluirMontaje: true });

  useEffect(() => {
    const id = String(registroId ?? '').trim();
    if (!activo || !id) return undefined;

    let vivo = true;
    propioRef.current = false;

    const intentarTomar = async (): Promise<void> => {
      try {
        const res = await formularioBloqueoService.adquirir(recurso, id);
        if (!vivo) return;
        propioRef.current = Boolean(res && !res.bloqueado);
        setEstado({ cargando: false, bloqueado: Boolean(res?.bloqueado), perdido: false, bloqueo: res?.bloqueo ?? null });
      } catch {
        if (!vivo) return;
        propioRef.current = false;
        setEstado({ cargando: false, bloqueado: false, perdido: false, bloqueo: null });
      }
    };

    const latido = async (): Promise<void> => {
      try {
        if (propioRef.current) {
          const res = await formularioBloqueoService.renovar(recurso, id);
          if (!vivo) return;
          if (res?.perdido) {
            propioRef.current = false;
            setEstado({ cargando: false, bloqueado: false, perdido: true, bloqueo: res.bloqueo ?? null });
          }
          return;
        }
        // Lo tiene otro: en cuanto se libere, se toma solo.
        const res = await formularioBloqueoService.estado(recurso, id);
        if (!vivo) return;
        if (res && !res.bloqueado) await intentarTomar();
        else if (res?.bloqueo) setEstado((previo) => ({ ...previo, bloqueo: res.bloqueo }));
      } catch {
        /* sin conexión con el servidor de bloqueos: se reintenta en el próximo latido */
      }
    };

    void intentarTomar();
    const timer = setInterval(() => { void latido(); }, LATIDO_MS);

    // Cambios avisados por el servidor (liberado, desbloqueado): se reacciona sin esperar el latido.
    const socket = getSocket();
    const alAvisar = (): void => { void latido(); };
    socket?.on(FORMULARIO_BLOQUEO_EVENTO, alAvisar);

    return () => {
      vivo = false;
      clearInterval(timer);
      socket?.off(FORMULARIO_BLOQUEO_EVENTO, alAvisar);
      if (propioRef.current) {
        propioRef.current = false;
        void formularioBloqueoService.liberar(recurso, id).catch(() => { /* vence solo por inactividad */ });
      }
    };
  }, [recurso, registroId, activo, intento]);

  return {
    ...estado,
    soloLectura: estado.cargando || estado.bloqueado || estado.perdido,
    reintentar,
  };
}

export default useBloqueoFormulario;
