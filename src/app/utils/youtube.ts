const HOSTS_YOUTUBE = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']);
const RE_ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * URL del reproductor para un enlace https de YouTube (watch, youtu.be, shorts, embed o live), o null si no lo es.
 * Debe aceptar lo mismo que `helpers/videos/youtube.js` del backend.
 */
export const urlReproductorYoutube = (url?: string): string | null => {
  let destino: URL;
  try {
    destino = new URL(String(url || '').trim());
  } catch {
    return null;
  }
  if (destino.protocol !== 'https:') return null;

  const [primero, segundo] = destino.pathname.split('/').filter(Boolean);
  let id: string | null | undefined = null;
  if (destino.hostname === 'youtu.be') id = primero;
  else if (HOSTS_YOUTUBE.has(destino.hostname)) {
    if (primero === 'watch') id = destino.searchParams.get('v');
    else if (['shorts', 'embed', 'live'].includes(primero)) id = segundo;
  }
  return id && RE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
};
