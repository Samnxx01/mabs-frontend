/** Token de sesión observado por eventos, sacado de BrandingProvider (§ Componentes sin lógica). */
import { useEffect, useState } from 'react';
import { getAuthToken } from '@/app/services/sesionService';
import { EVENTO_SESION_CAMBIADA } from '@/app/services/sesion/eventosSesion';

/** Token de sesión sin useAuth — evita fallos si HMR reordena providers. */
export function useSessionToken(): string | null {
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? String(getAuthToken() || '').trim() || null : null
  );

  useEffect(() => {
    const sync = (): void => {
      setToken(String(getAuthToken() || '').trim() || null);
    };
    window.addEventListener(EVENTO_SESION_CAMBIADA, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENTO_SESION_CAMBIADA, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return token;
}
