/**
 * Autorización de supervisor del POS, compartida por el turno (apertura y cierre) y la venta. Cuando el servidor
 * exige supervisor:
 * - PIN presente: carga quién puede autorizar en la caja, guarda el supervisor elegido y su PIN (solo en memoria) y
 *   reintenta la operación con ellos.
 * - Remota: pide un link de un solo uso para que el supervisor apruebe desde su sesión. Al llegar el aviso privado
 *   del socket (o al pulsar «Verificar») reconsulta el estado y, si fue aprobada, reintenta sin PIN: el servidor
 *   consume la autorización creada por el supervisor.
 * EN: Shared POS supervisor authorization (in-person PIN or remote link).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { posService, type AutorizacionPinPos } from '@/app/services/posService';
import {
  linkAutorizacionRemota, mensajeSupervisor, pideSupervisor,
  type OperacionSupervisor, type SolicitudRemotaPos, type SupervisorCajaPos,
} from '@/app/services/pos/supervisorPos';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

/** Estado del diálogo. EN: Dialog state. */
export interface SolicitudSupervisorPos {
  operacion: OperacionSupervisor;
  cajaId: string;
  monto: number;
  mensaje: string;
  supervisores: SupervisorCajaPos[];
  cargandoSupervisores: boolean;
  errorSupervisores: string;
  supervisorId: string;
  pin: string;
}

/** Link remoto en curso. EN: Remote link in progress. */
export interface RemotaPos extends SolicitudRemotaPos { link: string; enviando: boolean; error: string }

/** Lo que entrega quien pide supervisor: operación, caja, monto y cómo reintentar. */
export interface PeticionSupervisor {
  operacion: OperacionSupervisor;
  cajaId: string;
  monto?: number;
  /** Repite la operación; con `autorizacion` (PIN) o sin ella (autorización remota ya concedida). */
  reintentar: (autorizacion?: AutorizacionPinPos) => void;
}

export function useAutorizacionSupervisorPos() {
  const [solicitud, setSolicitud] = useState<SolicitudSupervisorPos | null>(null);
  const [remota, setRemota] = useState<RemotaPos | null>(null);
  const reintentarRef = useRef<PeticionSupervisor['reintentar'] | null>(null);

  /**
   * Abre (o actualiza) el diálogo si el error pide supervisor. Conserva lo elegido y limpia el PIN.
   * @returns true si el error se atiende con el diálogo.
   */
  const pedir = useCallback((error: unknown, peticion: PeticionSupervisor): boolean => {
    if (!pideSupervisor(error)) { setSolicitud(null); setRemota(null); return false; }
    const { operacion, cajaId, monto = 0 } = peticion;
    reintentarRef.current = peticion.reintentar;
    const mensaje = mensajeSupervisor(error, operacion);
    // Mismo diálogo abierto (PIN errado, por ejemplo): se conserva la lista y el supervisor elegido.
    if (solicitud && solicitud.cajaId === cajaId && solicitud.operacion === operacion) {
      setSolicitud({ ...solicitud, mensaje, pin: '' });
      return true;
    }
    setRemota(null);
    setSolicitud({ operacion, cajaId, monto, mensaje, supervisores: [], cargandoSupervisores: true, errorSupervisores: '', supervisorId: '', pin: '' });
    posService.supervisoresCaja(cajaId)
      .then((supervisores) => setSolicitud((s) => (s && s.cajaId === cajaId ? {
        ...s, supervisores, cargandoSupervisores: false, supervisorId: supervisores.find((x) => x.tienePin)?.id ?? '',
      } : s)))
      .catch((e: unknown) => setSolicitud((s) => (s && s.cajaId === cajaId ? {
        ...s, cargandoSupervisores: false, errorSupervisores: extractApiErrorMessage(e),
      } : s)));
    return true;
  }, [solicitud]);

  const elegirSupervisor = useCallback((supervisorId: string) => setSolicitud((s) => (s ? { ...s, supervisorId } : s)), []);
  /** Solo dígitos, hasta 8. */
  const cambiarPin = useCallback((pin: string) => setSolicitud((s) => (s ? { ...s, pin: pin.replace(/\D/g, '').slice(0, 8) } : s)), []);
  const cerrar = useCallback(() => { setSolicitud(null); setRemota(null); reintentarRef.current = null; }, []);

  /** Supervisor y PIN listos para reintentar; undefined si falta algo. */
  const autorizacion = useCallback((): AutorizacionPinPos | undefined => (
    solicitud?.supervisorId && solicitud.pin.length >= 4 ? { usuarioId: solicitud.supervisorId, pin: solicitud.pin } : undefined
  ), [solicitud]);

  /** Reintenta con el supervisor elegido y su PIN. */
  const confirmar = useCallback(() => {
    const a = autorizacion();
    if (a) reintentarRef.current?.(a);
  }, [autorizacion]);

  /** Pide el link de autorización remota para la operación del diálogo. */
  const solicitarRemota = useCallback(async () => {
    if (!solicitud || remota?.enviando) return;
    setRemota({ id: '', estado: 'PENDIENTE', venceEn: '', link: '', enviando: true, error: '' });
    try {
      const r = await posService.solicitarAutorizacionRemota({ cajaId: solicitud.cajaId, operacion: solicitud.operacion, monto: solicitud.monto });
      setRemota({ id: r.id, estado: r.estado, venceEn: r.venceEn, link: linkAutorizacionRemota(window.location.origin, r.token), enviando: false, error: '' });
    } catch (e) {
      setRemota({ id: '', estado: 'PENDIENTE', venceEn: '', link: '', enviando: false, error: extractApiErrorMessage(e) });
    }
  }, [solicitud, remota]);

  /** Reconsulta el estado; si fue aprobada, cierra el diálogo y reintenta sin PIN. */
  const verificarRemota = useCallback(async () => {
    if (!remota?.id) return;
    try {
      const r = await posService.estadoAutorizacionRemota(remota.id);
      if (r.estado === 'APROBADA') {
        const reintentar = reintentarRef.current;
        setSolicitud(null);
        setRemota(null);
        toast.success('El supervisor aprobó la autorización.');
        reintentar?.();
        return;
      }
      setRemota((x) => (x ? { ...x, estado: r.estado, motivoRechazo: r.motivoRechazo ?? null } : x));
    } catch (e) {
      setRemota((x) => (x ? { ...x, error: extractApiErrorMessage(e) } : x));
    }
  }, [remota]);

  const cancelarRemota = useCallback(async () => {
    const id = remota?.id;
    setRemota(null);
    if (!id) return;
    try { await posService.cancelarAutorizacionRemota(id); } catch { /* ya resuelta o vencida: no hay nada que cancelar */ }
  }, [remota]);

  // Aviso privado del servidor (o reconexión): reconsulta solo si hay un link pendiente.
  useEventoRealtime('autorizacionCaja', () => { if (remota?.id && remota.estado === 'PENDIENTE') void verificarRemota(); });

  // Al vencer el link deja de esperarse (sin consultas periódicas: un único temporizador hasta la hora de vencimiento).
  useEffect(() => {
    if (!remota?.venceEn || remota.estado !== 'PENDIENTE') return undefined;
    const espera = new Date(remota.venceEn).getTime() - Date.now();
    const timer = setTimeout(() => setRemota((x) => (x && x.estado === 'PENDIENTE' ? { ...x, estado: 'VENCIDA' } : x)), Math.max(0, espera));
    return () => clearTimeout(timer);
  }, [remota?.venceEn, remota?.estado]);

  return {
    solicitud, pedir, elegirSupervisor, cambiarPin, cerrar, autorizacion, confirmar,
    remota, solicitarRemota, verificarRemota, cancelarRemota,
  };
}

export type AutorizacionSupervisorPos = ReturnType<typeof useAutorizacionSupervisorPos>;
