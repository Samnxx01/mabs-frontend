import React from 'react';
import { toast } from 'sonner';
import servicio, { type ModoPinSupervisor, type PanelSupervisores } from '@/app/services/cajasParametrizacionService';
import { mensajeError } from '../cajas/cajasUtils';

/**
 * Modal «PIN de supervisores»: supervisores del alcance de las políticas (o de una), el PIN propio del usuario
 * autenticado (aleatorio o personalizado, confirmando su contraseña) y restablecer el de otro. El PIN generado se
 * muestra una sola vez y la contraseña no se conserva tras guardar.
 * EN: Supervisor PIN modal state.
 */
export function usePinSupervisores(politicaInicial: string | null) {
  const [politica, setPolitica] = React.useState<string>(politicaInicial ?? '');
  const [panel, setPanel] = React.useState<PanelSupervisores | null>(null);
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState('');
  const [modo, setModo] = React.useState<ModoPinSupervisor>('ALEATORIO');
  const [pin, setPin] = React.useState('');
  const [contrasena, setContrasena] = React.useState('');
  const [pinGenerado, setPinGenerado] = React.useState<string | null>(null);
  const [guardando, setGuardando] = React.useState(false);
  const [porRestablecer, setPorRestablecer] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);

  // Recarga al cambiar de política o tras escribir; descarta respuestas de una política anterior.
  React.useEffect(() => {
    let vigente = true;
    servicio.supervisores(politica || undefined)
      .then((p) => { if (vigente) { setPanel(p); setError(''); } })
      .catch((e: unknown) => { if (vigente) setError(mensajeError(e, 'No se pudieron cargar los supervisores.')); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [politica, version]);

  const elegirPolitica = (codigo: string) => { setCargando(true); setPolitica(codigo); };
  const recargar = () => { setCargando(true); setVersion((v) => v + 1); };

  const guardarMiPin = async () => {
    if (guardando || !contrasena) return;
    setGuardando(true);
    setError('');
    try {
      const r = await servicio.configurarMiPin(modo, contrasena, modo === 'PERSONALIZADO' ? pin : undefined);
      setPinGenerado(r.pinGenerado);
      setPin('');
      setContrasena('');
      toast.success(r.pinGenerado ? 'PIN generado. Anótalo: no se volverá a mostrar.' : 'PIN guardado.');
      recargar();
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el PIN.'));
    } finally {
      setGuardando(false);
    }
  };

  const restablecer = async (usuarioId: string) => {
    if (guardando) return;
    setGuardando(true);
    setError('');
    try {
      await servicio.restablecerPin(usuarioId);
      toast.success('PIN restablecido: el supervisor debe crear uno nuevo.');
      setPorRestablecer(null);
      recargar();
    } catch (e) {
      setError(mensajeError(e, 'No se pudo restablecer el PIN.'));
    } finally {
      setGuardando(false);
    }
  };

  return {
    politica, elegirPolitica, panel, cargando, error,
    modo, setModo, pin, setPin: (v: string) => setPin(v.replace(/\D/g, '').slice(0, 8)), contrasena, setContrasena,
    pinGenerado, guardando, guardarMiPin, porRestablecer, setPorRestablecer, restablecer,
  };
}
