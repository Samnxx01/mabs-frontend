/** Última ruta home del panel recordada en el navegador. */
import { normalizeRoutePath } from '../routePathNormalizer';

export const PRIVATE_HOME_ROUTE_CACHE_KEY = 'mabs_private_home_route';

/** Ruta recordada, o `null` si no hay o es el genérico `/admin`. */
export const readCachedPrivateHomeRoute = (): string | null => {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(PRIVATE_HOME_ROUTE_CACHE_KEY);
    if (!raw) return null;
    const normalized = normalizeRoutePath(raw);
    return normalized && normalized !== '/admin' ? normalized : null;
};

/** Recuerda la ruta (ignora vacías y `/admin`). */
export const writeCachedPrivateHomeRoute = (path: string | null | undefined): void => {
    if (typeof window === 'undefined') return;
    const normalized = path ? normalizeRoutePath(path) : '';
    if (!normalized || normalized === '/admin') return;
    window.localStorage.setItem(PRIVATE_HOME_ROUTE_CACHE_KEY, normalized);
};
