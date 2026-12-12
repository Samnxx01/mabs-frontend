import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  consultarConfiguracionDiagnostico, guardarConfiguracionDiagnostico,
  type ConfiguracionDiagnostico as Configuracion, type SeleccionDiagnostico,
} from '@/app/services/configuracionDiagnosticoService';
import { useDominiosRealtime } from '@/app/realtime/useDominiosRealtime';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/** Selección guardada en el servidor, en la forma que edita el formulario. */
const seleccionDe = (data: Configuracion): SeleccionDiagnostico => ({
  backend: data.seleccion?.backend || '',
  frontend: data.seleccion?.frontend || '',
  ofuscarErrores: data.ofuscarErrores !== false,
  entorno: data.entorno || 'AUTO',
});

/**
 * Estado, efectos y acciones del formulario de dominios del diagnóstico.
 * @returns Configuración consultada, borrador editable y acciones de cambio y guardado.
 */
export function useConfiguracionDiagnostico() {
  const { user } = useAuth();
  const [configuracion, setConfiguracion] = useState<Configuracion | null>(null);
  const [valores, setValores] = useState<SeleccionDiagnostico>({ backend: '', frontend: '', ofuscarErrores: true });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  // Marca de cambios sin guardar: la recarga en vivo no pisa el borrador.
  const editadoRef = useRef(false);

  const identificar = (data: Configuracion) => {
    editadoRef.current = false;
    setConfiguracion(data);
    setValores(seleccionDe(data));
  };

  // Al cambiar la sesión se descarta la configuración anterior (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([user?.correo], () => setConfiguracion(null));
  useEffect(() => {
    let activo = true;
    if (!user) return;
    void consultarConfiguracionDiagnostico().then(data => { if (activo) identificar(data); })
      .catch(e => { if (activo) setError(e instanceof Error ? e.message : 'No se pudo cargar la configuración.'); });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo se vuelve a consultar al cambiar la sesión (correo); incluir `user` o `identificar` repetiría la petición en cada render
  }, [user?.correo]);

  // Cambiaron los dominios o la configuración en otra sesión: se refrescan opciones y diagnóstico en silencio.
  useDominiosRealtime(async () => {
    if (!user) return;
    const data = await consultarConfiguracionDiagnostico();
    setConfiguracion(data);
    if (!editadoRef.current) setValores(seleccionDe(data));
  }, ['dominios']);

  /** Aplica un cambio del usuario al borrador y borra el aviso anterior. */
  const cambiar = (cambio: Partial<SeleccionDiagnostico>) => {
    editadoRef.current = true;
    setValores(prev => ({ ...prev, ...cambio }));
    setAviso('');
  };

  const guardar = async () => {
    setGuardando(true); setError(''); setAviso('');
    try {
      identificar(await guardarConfiguracionDiagnostico(valores));
      setAviso('Configuración guardada. Las conexiones y el proxy del sistema conservan sus destinos.');
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar la configuración.'); }
    finally { setGuardando(false); }
  };

  return { user, configuracion, valores, guardando, error, aviso, cambiar, guardar };
}
