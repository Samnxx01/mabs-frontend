/** Identidad de sesion/apertura para impedir efectos de operaciones anteriores. No concede permisos. */
import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';

/**
 * @param apertura Clave visual opcional. Actor/rol/tenant vienen del proveedor de autenticacion.
 * @returns Scope y guardias de vigencia/montaje; volver a una clave anterior no revive callbacks viejos.
 * @throws Error si falta AuthProvider, igual que useAuth.
 */
export function useContextoComisiones(apertura = '') {
  const { user, token } = useAuth();
  const key = JSON.stringify([user?._id, user?.rol, user?.auth?.tenantScope, Boolean(token), apertura]);
  const contexto = useRef({ key });
  if (contexto.current.key !== key) contexto.current = { key };
  const scope = contexto.current, montado = useRef(false);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  const vigente = useCallback(() => montado.current && contexto.current === scope, [scope]);
  const estaMontado = useCallback(() => montado.current, []);
  return { scope, vigente, estaMontado };
}
