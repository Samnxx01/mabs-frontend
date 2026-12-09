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
  const contexto = useRef({ key: scopeKey });
  if (contexto.current.key !== scopeKey) contexto.current = { key: scopeKey };
  const scope = contexto.current, activo = useRef(false), pendiente = useRef<Promise<ResultadoAltaUsuario | undefined> | null>(null);
  const posterior = useRef(despues); posterior.current = despues;
  const [cargando, setCargando] = useState(false), [error, setError] = useState<Error | null>(null);
  const actual = () => activo.current && contexto.current === scope;
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  useEffect(() => { setError(null); }, [scope]);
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
