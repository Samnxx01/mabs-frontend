import { useEffect, useRef, useState } from 'react';
import { notificarResultadoAlta } from '@/app/services/acceso/resultadoCorreo';
import type { ResultadoAltaUsuario } from '@/app/types/acceso/resultadoCorreo';

/** Un alta por formulario en vuelo; errores/success de otra identidad no alteran ni cierran su nuevo modal. */
export function useAltaUsuarioTenant<T>({ crear, scopeKey, despues, mensaje }: {
  crear: (data: T) => Promise<ResultadoAltaUsuario>;
  scopeKey: string;
  despues: () => Promise<unknown>;
  mensaje: string;
}) {
  const [cargando, setCargando] = useState(false), [error, setError] = useState<Error | null>(null);
  // El ámbito es un objeto nuevo por identidad; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState({ key: scopeKey });
  let scope = ambito;
  if (ambito.key !== scopeKey) {
    scope = { key: scopeKey }; setAmbito(scope);
    // Un error de otra identidad no se muestra en el nuevo ámbito.
    setError(null);
  }
  const contexto = useRef(scope), activo = useRef(false), pendiente = useRef<Promise<ResultadoAltaUsuario | undefined> | null>(null);
  const posterior = useRef(despues);
  const actual = () => activo.current && contexto.current === scope;
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  // El ámbito vigente y el último "despues" se guardan en un efecto, no durante el render.
  useEffect(() => { contexto.current = scope; posterior.current = despues; });
  const ejecutar = (data: T): Promise<ResultadoAltaUsuario | undefined> => {
    if (!actual()) return Promise.resolve(undefined);
    if (pendiente.current) return pendiente.current;
    setCargando(true); setError(null);
    const work = (async () => {
      try {
        const result = await Promise.resolve().then(() => crear(data));
        if (!actual()) return undefined;
        notificarResultadoAlta(result, mensaje);
        // El GET posterior no debe convertir una cuenta confirmada en un alta aparentemente fallida.
        try { await posterior.current(); } catch { /* El listado muestra su propio error; no se repite el POST. */ }
        return actual() ? result : undefined;
      } catch (err) {
        if (!actual()) return undefined;
        const mensajeError = err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err);
        setError(err instanceof Error ? err : new Error(mensajeError));
        throw err;
      } finally {
        pendiente.current = null;
        if (activo.current) setCargando(false);
      }
    })();
    pendiente.current = work;
    return work;
  };
  return { ejecutar, cargando, error };
}
