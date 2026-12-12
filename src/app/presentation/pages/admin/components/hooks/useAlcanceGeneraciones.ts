// Alcance por roles de las generaciones de referidos/ventas: consulta y guardado.
import { useState } from 'react';
import { getApi, putApi } from '@/app/services/admin/alcanceGeneracionesButtonService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

type Config = { roles: string[]; rolesDisponibles: string[] };

/**
 * @param modulo Módulo cuyo alcance se administra.
 * @param onSaved Aviso tras guardar; se espera antes de cerrar.
 */
export function useAlcanceGeneraciones(modulo: 'referidos' | 'ventas', onSaved: () => void | Promise<void>) {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<Config | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const endpoint = '/api/comisiones-origen/alcance-generaciones/' + modulo;
  const abrir = async () => {
    setOpen(true); setConfig(null); setError(''); setDirty(false);
    try { const response = await getApi(endpoint); setConfig(response.data); }
    catch { setError('No se pudo cargar el alcance.'); }
  };
  const guardar = async () => {
    if (!config) return;
    setSaving(true); setError('');
    try {
      await putApi(endpoint, config);
      await onSaved(); setOpen(false);
    } catch { setError('No se pudo guardar el alcance.'); }
    finally { setSaving(false); }
  };

  /** Añade o retira un rol autorizado en la configuración en edición. */
  const marcarRol = (rol: string, marcado: boolean) => {
    if (!config) return;
    setDirty(true);
    setConfig({ ...config, roles: marcado ? [...new Set([...config.roles, rol])] : config.roles.filter(value => value !== rol) });
  };

  // Recarga la politica recibida por socket sin pisar roles que el usuario ya cambio.
  useParametrizacionRealtime(['arbol-ventas'], async () => {
    try { const response = await getApi(endpoint); setConfig(response.data); }
    catch { setError('No se pudo actualizar el alcance recibido por socket.'); }
  }, open && !saving, dirty);
  return { open, setOpen, config, saving, error, abrir, guardar, marcarRol };
}
