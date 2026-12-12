import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  actualizarModoAutorizacion,
  asignarModoARol,
  crearModoAutorizacion,
  listarModosAutorizacion,
  type ComportamientoModo,
  type ModoAutorizacion,
  type RolConModo,
} from '../api/modosAutorizacion.api';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

const mensajeError = (e: unknown, fallback: string): string =>
  e instanceof Error && e.message ? e.message : fallback;

type Borrador = { clave: string; etiqueta: string; descripcion: string; comportamiento: ComportamientoModo };
const BORRADOR_VACIO: Borrador = { clave: '', etiqueta: '', descripcion: '', comportamiento: 'MARCO_AFILIADO' };

/**
 * Estado, efectos y acciones del diálogo de modos de autorización.
 * @param onCambio Avisa a la página para que recargue los roles y el techo.
 * @param rolId Limita la lista a un rol.
 * @returns Catálogo, roles, borrador del modo nuevo y acciones.
 */
export function useModosAutorizacion({ onCambio, rolId }: { onCambio?: () => void; rolId?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [modos, setModos] = useState<ModoAutorizacion[]>([]);
  const [roles, setRoles] = useState<RolConModo[]>([]);
  const [borrador, setBorrador] = useState<Borrador>(BORRADOR_VACIO);

  /** Pinta el catálogo y los roles (los del rol filtrado si se indicó). */
  const aplicarCatalogo = useCallback((res: Awaited<ReturnType<typeof listarModosAutorizacion>>) => {
    setModos(res.items);
    setRoles(rolId ? res.roles.filter((r) => r.iud === rolId) : res.roles);
  }, [rolId]);

  const consultar = useCallback(async () => {
    aplicarCatalogo(await listarModosAutorizacion());
  }, [aplicarCatalogo]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      await consultar();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cargar el catálogo de modos de autorización.'));
    } finally {
      setCargando(false);
    }
  }, [consultar]);

  // Al abrir (o cambiar el rol filtrado) el indicador se enciende durante el render, igual que lo hacía `cargar`.
  useAjustarAlCambiar([abierto, rolId], () => {
    if (abierto) setCargando(true);
  }, { incluirMontaje: true });

  // Misma carga que `cargar`, escrita con promesas: el indicador ya se encendió en el ajuste de arriba.
  useEffect(() => {
    if (!abierto) return;
    listarModosAutorizacion()
      .then(aplicarCatalogo)
      .catch((e: unknown) => toast.error(mensajeError(e, 'No se pudo cargar el catálogo de modos de autorización.')))
      .finally(() => setCargando(false));
  }, [abierto, aplicarCatalogo]);

  // Modos o asignaciones cambiados en otra sesión: se actualizan sin carga y sin tocar el borrador.
  useEventoRealtime('modosAutorizacionRol', () => {
    if (!abierto) return;
    consultar().catch(() => { /* se conserva lo visible */ });
  });

  const activos = modos.filter((m) => m.activo);

  const crear = async (): Promise<void> => {
    setGuardando('crear');
    try {
      await crearModoAutorizacion({
        clave: borrador.clave.trim().toUpperCase(),
        etiqueta: borrador.etiqueta.trim(),
        descripcion: borrador.descripcion.trim(),
        comportamiento: borrador.comportamiento,
      });
      toast.success('Modo creado.');
      setBorrador(BORRADOR_VACIO);
      await cargar();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo crear el modo.'));
    } finally {
      setGuardando(null);
    }
  };

  const cambiarActivo = async (modo: ModoAutorizacion, activo: boolean): Promise<void> => {
    if (!modo.iud) return;
    setGuardando(modo.clave);
    try {
      await actualizarModoAutorizacion(modo.iud, { activo });
      await cargar();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo actualizar el modo.'));
    } finally {
      setGuardando(null);
    }
  };

  const asignar = async (rol: RolConModo, clave: string): Promise<void> => {
    if (clave === rol.modoAutorizacion) return;
    setGuardando(rol.iud);
    try {
      await asignarModoARol(rol.iud, clave);
      toast.success(`Rol ${rol.rol}: modo ${clave}.`);
      await cargar();
      onCambio?.();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo asignar el modo al rol.'));
    } finally {
      setGuardando(null);
    }
  };

  const borradorValido = borrador.clave.trim().length >= 3 && borrador.etiqueta.trim().length > 0;

  return {
    abierto, setAbierto, cargando, guardando, modos, roles, borrador, setBorrador,
    activos, borradorValido, crear, cambiarActivo, asignar,
  };
}
