// Sólo cachés de módulo. Nunca se guarda el JWT ni se incorpora a claves de caché.
const caches = new Set<{ clear(): void }>();

export function crearCacheDeSesion<K, V>() {
  const cache = new Map<K, V>();
  caches.add(cache);
  return cache;
}

export function limpiarCachesGobernanza() {
  for (const cache of caches) cache.clear();
}
