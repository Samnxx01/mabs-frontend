import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { puedeDesbloquearFormularios } from '@/app/services/acceso/permisosPantalla';
import formularioBloqueoService, { type FormularioBloqueo } from '@/app/services/formularioBloqueoService';
import { useFormularioBloqueoRealtime } from '@/app/realtime/useFormularioBloqueoRealtime';

/**
 * Lista de formularios bloqueados y su desbloqueo, para quien tiene permiso.
 * @returns Autorización, diálogos, bloqueos, banderas de proceso y acciones.
 */
export function useFormulariosBloqueados() {
  const { user } = useAuth();
  const autorizado = puedeDesbloquearFormularios(user);

  const [abierto, setAbierto] = useState(false);

  const [auditoriaAbierta, setAuditoriaAbierta] = useState(false);
  const [bloqueos, setBloqueos] = useState<FormularioBloqueo[]>([]);
  const [cargando, setCargando] = useState(false);
  const [desbloqueandoId, setDesbloqueandoId] = useState<string | null>(null);

  /** Lectura silenciosa (sin tocar `cargando`): segura de invocar desde un efecto. */
  const leerSilencioso = useCallback(async (forzar: boolean): Promise<void> => {
    try {
      setBloqueos(await formularioBloqueoService.listar(forzar));
    } catch {
      /* se conserva la última lista */
    }
  }, []);

  const cargar = useCallback(async (silencioso = false, forzar = false): Promise<void> => {
    if (silencioso) return leerSilencioso(forzar);
    setCargando(true);
    try {
      await leerSilencioso(true);
    } finally {
      setCargando(false);
    }
  }, [leerSilencioso]);

  // Sin polling: carga al autorizarse/abrir el panel y se refresca cuando el servidor avisa (socket) que cambió un bloqueo.
  useEffect(() => {
    if (!autorizado) return;
    // Lectura silenciosa en línea (misma que `cargar(true)`): no toca `cargando` y conserva la última lista si falla.
    void formularioBloqueoService.listar(false).then(setBloqueos).catch(() => { /* se conserva la última lista */ });
    // `abierto` se mantiene como dependencia: abrir el panel repite la lectura.
  }, [autorizado, abierto]);
  useFormularioBloqueoRealtime(() => cargar(true, true), autorizado);

  /** Abre el panel y recarga la lista. */
  const abrirPanel = (): void => {
    setAbierto(true);
    void cargar();
  };

  const desbloquear = async (bloqueo: FormularioBloqueo): Promise<void> => {
    setDesbloqueandoId(bloqueo.id);
    try {
      await formularioBloqueoService.desbloquear(bloqueo.id);
      toast.success('Formulario desbloqueado');
      await cargar(true, true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo desbloquear el formulario');
    } finally {
      setDesbloqueandoId(null);
    }
  };

  return {
    autorizado,
    abierto,
    setAbierto,
    abrirPanel,
    auditoriaAbierta,
    setAuditoriaAbierta,
    bloqueos,
    cargando,
    cargar,
    desbloqueandoId,
    desbloquear,
  };
}
