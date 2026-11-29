import { useState } from 'react';
import { toast } from 'react-toastify';
import { getReglasMenuRol, guardarReglasMenuRol, type ReglasMenuRol } from '@/app/services/reglasMenuRolService';

const mensaje = (error: unknown, porDefecto: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : porDefecto;

/** Estado del diálogo de reglas de menú del rol seleccionado en el techo. */
export function useReglasMenuRol(rolId: string | null) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<ReglasMenuRol | null>(null);
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const aplicar = (data: ReglasMenuRol): void => {
    setDatos(data);
    setOcultas(new Set(data.opciones.filter((o) => o.oculta).map((o) => o.ruta)));
  };

  const cargar = async (): Promise<void> => {
    if (!rolId) return;
    setCargando(true);
    setError('');
    setDatos(null);
    try {
      aplicar(await getReglasMenuRol(rolId));
    } catch (e) {
      setError(mensaje(e, 'No se pudieron consultar las reglas de menú.'));
    } finally {
      setCargando(false);
    }
  };

  const abrir = (siguiente: boolean): void => {
    setAbierto(siguiente);
    if (siguiente) void cargar();
  };

  const mostrar = (ruta: string, visible: boolean): void =>
    setOcultas((actual) => {
      const nuevo = new Set(actual);
      if (visible) nuevo.delete(ruta);
      else nuevo.add(ruta);
      return nuevo;
    });

  const guardar = async (): Promise<void> => {
    if (!rolId) return;
    setGuardando(true);
    try {
      aplicar(await guardarReglasMenuRol(rolId, [...ocultas]));
      toast.success('Reglas de menú guardadas.');
      setAbierto(false);
    } catch (e) {
      toast.error(mensaje(e, 'No se pudieron guardar las reglas de menú.'));
    } finally {
      setGuardando(false);
    }
  };

  return { abierto, abrir, datos, ocultas, mostrar, cargando, guardando, error, cargar, guardar };
}
