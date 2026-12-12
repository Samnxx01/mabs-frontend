import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  getConfigEstadoSistema,
  guardarConfigEstadoSistema,
  type ConfigEstadoSistema,
  type TiemposEstadoSistema,
} from '@/app/services/estadoSistemaConfigService';

type Formulario = Record<keyof TiemposEstadoSistema, string>;

const aFormulario = (t: TiemposEstadoSistema): Formulario => ({
  intervaloMinutos: String(t.intervaloMinutos),
  inactividadMinutos: String(t.inactividadMinutos),
});

const mensaje = (error: unknown, porDefecto: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : porDefecto;

/** Estado y acciones de la parametrización del vigilante de estado. */
export function useParametrizacionEstadoSistema() {
  const [config, setConfig] = useState<ConfigEstadoSistema | null>(null);
  const [formulario, setFormulario] = useState<Formulario>({ intervaloMinutos: '', inactividadMinutos: '' });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const data = await getConfigEstadoSistema();
      setConfig(data);
      setFormulario(aFormulario(data));
    } catch (e) {
      setError(mensaje(e, 'No se pudo consultar la parametrización.'));
    } finally {
      setCargando(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  useEffect(() => { void cargar(); }, [cargar]);

  const cambiar = (campo: keyof TiemposEstadoSistema, valor: string): void =>
    setFormulario((actual) => ({ ...actual, [campo]: valor.replace(/\D/g, '') }));

  const restaurar = (): void => { if (config) setFormulario(aFormulario(config.porDefecto)); };

  const guardar = async (): Promise<void> => {
    setGuardando(true);
    try {
      const data = await guardarConfigEstadoSistema({
        intervaloMinutos: Number(formulario.intervaloMinutos),
        inactividadMinutos: Number(formulario.inactividadMinutos),
      });
      setConfig(data);
      setFormulario(aFormulario(data));
      toast.success('Tiempos guardados y aplicados.');
    } catch (e) {
      toast.error(mensaje(e, 'No se pudo guardar la parametrización.'));
    } finally {
      setGuardando(false);
    }
  };

  return { config, formulario, cargando, guardando, error, cargar, cambiar, restaurar, guardar };
}
