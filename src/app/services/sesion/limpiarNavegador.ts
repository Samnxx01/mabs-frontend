/**
 * Limpieza completa del navegador: cierra la sesión en el servidor y borra datos locales, cookies, caché y service
 * workers, en ese orden.
 */
import { logout } from '@/app/services/authService';
import { clearSessionCaches } from '@/app/services/routeService';

/** Borra todas las cookies visibles desde JS probando las variantes de dominio y ruta con que pudieron crearse. */
const borrarCookies = (): void => {
    const host = window.location.hostname;
    const partes = host.split('.');
    const dominios = ['', host, `.${host}`];
    for (let i = 1; i < partes.length - 1; i += 1) dominios.push(`.${partes.slice(i).join('.')}`);
    const rutas = ['/', window.location.pathname.replace(/\/[^/]*$/, '') || '/'];
    document.cookie.split(';').forEach((c) => {
        const nombre = c.split('=')[0].trim();
        if (!nombre) return;
        dominios.forEach((d) => rutas.forEach((r) => {
            document.cookie = `${nombre}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=${r}${d ? `; domain=${d}` : ''}`;
        }));
    });
};

export async function limpiarNavegador(): Promise<void> {
  // 1) La sesión vive en una cookie httpOnly: solo el backend puede borrarla.
  await logout();
  clearSessionCaches();
  // 2) Datos locales y cookies visibles desde JS.
  try { window.localStorage.clear(); } catch { /* storage bloqueado */ }
  try { window.sessionStorage.clear(); } catch { /* storage bloqueado */ }
  try {
    const dbs = await (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.();
    dbs?.forEach((db) => { if (db.name) indexedDB.deleteDatabase(db.name); });
  } catch { /* no soportado */ }
  borrarCookies();
  // 3) Caché y service workers.
  if (typeof caches !== 'undefined') {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  }
  if ('serviceWorker' in navigator) {
    const registros = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registros.map((registro) => registro.unregister()));
  }
}
