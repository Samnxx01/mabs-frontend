/**
 * Reduce una foto antes de subirla (ancho máximo y WebP) para que los banners no pesen de más en la portada.
 * Ante cualquier duda devuelve el archivo original: otros formatos, navegador sin soporte, imagen ya liviana o
 * resultado más pesado que el original.
 */
const ANCHO_MAXIMO = 1920;
const PESO_SIN_TOCAR = 250 * 1024;
const CALIDAD = 0.82;

export async function optimizarImagenSubida(archivo: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type) || archivo.size <= PESO_SIN_TOCAR) return archivo;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return archivo;
  try {
    const imagen = await createImageBitmap(archivo);
    const escala = Math.min(1, ANCHO_MAXIMO / imagen.width);
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.width * escala);
    lienzo.height = Math.round(imagen.height * escala);
    lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    imagen.close();
    const salida = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, 'image/webp', CALIDAD));
    if (!salida || salida.type !== 'image/webp' || salida.size >= archivo.size) return archivo;
    return new File([salida], archivo.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return archivo;
  }
}
