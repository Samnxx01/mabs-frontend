import { useEffect, useState } from 'react';
import { COOKIE_CONSENT_EVENT, readCookieConsent, saveCookieConsent } from '@/app/services/cookieConsentService';

/**
 * Estado del aviso de cookies, sincronizado entre pestañas.
 * @returns Consentimiento vigente, modo de consulta, aviso de almacenamiento bloqueado y acciones.
 */
export function useAvisoCookies() {
  const [consent, setConsent] = useState(readCookieConsent);
  const [editing, setEditing] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const sync = () => setConsent(readCookieConsent());
    window.addEventListener('storage', sync);
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
    };
  }, []);

  /** Guarda la confirmación y avisa si el navegador no permite conservarla. */
  const choose = () => {
    saveCookieConsent();
    setEditing(false);
    try {
      localStorage.setItem('mabs_consent_storage_check', '1');
      localStorage.removeItem('mabs_consent_storage_check');
      setStorageError(false);
    } catch { setStorageError(true); }
  };

  return { consent, editing, setEditing, storageError, choose };
}
