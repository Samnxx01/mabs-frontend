/**
 * Memoria local de las rutas cuyo carrusel llegó vacío, para no reservarles un hueco que después desaparezca.
 * Sin almacenamiento disponible se asume que hay banner.
 */
const clave = (ruta: string): string => `mabs_banner_vacio:${ruta}`;

export const bannerEstabaVacio = (ruta: string): boolean => {
  try {
    return window.localStorage.getItem(clave(ruta)) === '1';
  } catch {
    return false;
  }
};

export const recordarBannerVacio = (ruta: string, vacio: boolean): void => {
  try {
    if (vacio) window.localStorage.setItem(clave(ruta), '1');
    else window.localStorage.removeItem(clave(ruta));
  } catch {
    /* almacenamiento bloqueado: solo se pierde la optimización */
  }
};

/** Guarda la primera imagen del carrusel para que `index.html` la precargue en la próxima visita. */
export const recordarImagenBanner = (ruta: string, url: string): void => {
  try {
    if (url && !url.startsWith('data:')) window.localStorage.setItem(`mabs_banner_imagen:${ruta}`, url);
    else window.localStorage.removeItem(`mabs_banner_imagen:${ruta}`);
  } catch {
    /* almacenamiento bloqueado: solo se pierde la precarga */
  }
};
