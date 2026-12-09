export const COOKIE_CONSENT_EVENT = 'mabs:cookie-consent';
const STORAGE_KEY = 'mabs_cookie_notice_v2';
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
export type CookieConsent = { savedAt: number; version: 2 };
let memoryConsent: CookieConsent | null = null;

export function readCookieConsent(): CookieConsent | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const value = raw ? JSON.parse(raw) : memoryConsent;
    if (value?.version === 2
      && typeof value.savedAt === 'number' && value.savedAt <= Date.now()
      && Date.now() - value.savedAt < MAX_AGE) return value;
  } catch { return memoryConsent; }
  return null;
}


export function saveCookieConsent(): void {
  memoryConsent = { savedAt: Date.now(), version: 2 };
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryConsent)); }
  catch { /* Mantener la elección en memoria si el navegador bloquea el almacenamiento. */ }
  window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
}
