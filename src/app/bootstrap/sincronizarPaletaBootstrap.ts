import { apiFetchPublic } from '@/app/services/api';
import { fusionarColoresApp } from '@/app/services/coloresAppService';
import { aplicarPaletaEnApp, restaurarPaletaLocal, type ColoresPaleta } from '@/app/utils/ColorUtils';

/**
 * Al arrancar: restaura la paleta en caché (de forma síncrona, antes del primer `await`) y la confirma con el
 * endpoint público sin bloquear el montaje de React. Si la consulta falla, no pisa una paleta que otro cargador
 * (BrandingProvider) ya haya aplicado y guardado mientras tanto.
 */
export async function sincronizarPaletaAlArrancar(timeoutMs = 15000): Promise<void> {
  restaurarPaletaLocal();

  const ac = new AbortController();
  const to = window.setTimeout(() => ac.abort(), timeoutMs);

  try {
    const res = await apiFetchPublic('/api/colores-app/publica', { signal: ac.signal });
    if (res?.colores && typeof res.colores === 'object') {
      aplicarPaletaEnApp(fusionarColoresApp(res.colores) as ColoresPaleta);
    } else if (!restaurarPaletaLocal()) {
      aplicarPaletaEnApp(fusionarColoresApp() as ColoresPaleta);
    }
  } catch {
    if (!restaurarPaletaLocal()) {
      aplicarPaletaEnApp(fusionarColoresApp() as ColoresPaleta);
    }
  } finally {
    window.clearTimeout(to);
  }
}
