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

  const cargar = useCallback(async (silencioso = false, forzar = false): Promise<void> => {
    if (!silencioso) setCargando(true);
    try {
      setBloqueos(await formularioBloqueoService.listar(forzar || !silencioso));
    } catch {
      /* se conserva la última lista */
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  // Sin polling: carga al autorizarse/abrir el panel y se refresca cuando el servidor avisa (socket) que cambió un bloqueo.
  useEffect(() => {
    if (!autorizado) return;
    void cargar(true);
  }, [autorizado, abierto, cargar]);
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
