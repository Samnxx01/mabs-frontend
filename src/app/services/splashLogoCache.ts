import type { SplashLogoResponse } from './splashLogoService';

// Shared state only: no API dependency or browser listeners.
type CacheEntry = { at: number; data: SplashLogoResponse | null };
export const splashLogoMemoryCache = new Map<'auth' | 'anon', CacheEntry>();
export const splashLogoInflight = new Map<'auth' | 'anon', Promise<SplashLogoResponse | null>>();

export const invalidateSplashLogoCache = (): void => {
  splashLogoMemoryCache.clear();
  splashLogoInflight.clear();
};
