/** Último estado del sistema conocido, para mostrarlo si el servidor no responde. */
import type { HealthResponse } from '@/app/services/healthService';

const CACHE_KEY = 'health_status_cache';

export interface HealthCache { data: HealthResponse; savedAt: string; }

export function saveHealthCache(data: HealthResponse): void {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ data, savedAt: new Date().toISOString() })); } catch { /* quota — ignorar */ }
}

export function loadHealthCache(): HealthCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as HealthCache) : null;
  } catch {
    return null;
  }
}
