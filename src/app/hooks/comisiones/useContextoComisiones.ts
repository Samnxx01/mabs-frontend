/** Identidad de sesion/apertura para impedir efectos de operaciones anteriores. No concede permisos. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';

/**
 * @param apertura Clave visual opcional. Actor/rol/tenant vienen del proveedor de autenticacion.
 * @returns Scope y guardias de vigencia/montaje; volver a una clave anterior no revive callbacks viejos.
 * @throws Error si falta AuthProvider, igual que useAuth.
 */
export function useContextoComisiones(apertura = '') {
  const { user, token } = useAuth();
  const key = JSON.stringify([user?._id, user?.rol, user?.auth?.tenantScope, Boolean(token), apertura]);
  // El scope es un objeto nuevo por clave; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState({ key });
  let scope = ambito;
  if (ambito.key !== key) { scope = { key }; setAmbito(scope); }
  const contexto = useRef(scope), montado = useRef(false);
  useEffect(() => { montado.current = true; return () => { montado.current = false; }; }, []);
  // El scope vigente se guarda en un efecto (declarado antes que los del consumidor).
  useEffect(() => { contexto.current = scope; });
  const vigente = useCallback(() => montado.current && contexto.current === scope, [scope]);
  const estaMontado = useCallback(() => montado.current, []);
  return { scope, vigente, estaMontado };
}
