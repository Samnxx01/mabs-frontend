import { useEffect, useRef } from 'react';

/** Distingue lecturas y operaciones de cada selección de tenant; no autoriza acceso ni hace HTTP. */
export function useGuardiaReglasDios() {
  const activo = useRef(false);
  const scope = useRef({ tenantId: '', version: 0 });
  const lectura = useRef(0);
  const operacion = useRef(false);
  useEffect(() => {
    activo.current = true;
    return () => { activo.current = false; ++lectura.current; };
  }, []);
  const esScopeActual = (token: { tenantId: string; version: number }) => activo.current
    && token.tenantId === scope.current.tenantId && token.version === scope.current.version;
  return {
    seleccionarTenant(id: string) {
      ++lectura.current;
      if (id !== scope.current.tenantId) scope.current = { tenantId: id, version: scope.current.version + 1 };
    },
    iniciarLectura(id: string) {
      if (!activo.current || !id || id !== scope.current.tenantId) return null;
      return { ...scope.current, solicitud: ++lectura.current };
    },
    esLecturaActual(token: { tenantId: string; version: number; solicitud: number }) {
      return esScopeActual(token) && token.solicitud === lectura.current;
    },
    iniciarOperacion() {
      if (!activo.current || !scope.current.tenantId || operacion.current) return null;
      operacion.current = true;
      return { ...scope.current };
    },
    esScopeActual,
    liberarOperacion() { operacion.current = false; },
  };
}
