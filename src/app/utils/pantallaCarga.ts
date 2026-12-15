/** Decisiones puras de la pantalla de carga. */

/** Es pública si no hay sesión o la dirección es de una vista abierta. */
export function esRutaPublica(pathname: string, haySesion: boolean): boolean {
    const ruta = pathname.toLowerCase();
    return !haySesion || ruta.startsWith('/public/') || ruta === '/' || ruta.includes('/registro') || ruta.includes('/login');
}

/** Fondo parametrizado con un degradado encima para que el texto se lea; sin imagen no define nada. */
export function imagenFondoCarga(url: string): string | undefined {
    return url
        ? `linear-gradient(135deg, hsl(var(--background) / .92), hsl(var(--background) / .72)), url("${url}")`
        : undefined;
}

export function textosPantallaCarga(publica: boolean): { etiquetaModo: string; titulo: string } {
    return publica
        ? { etiquetaModo: 'Vista publica', titulo: 'Cargando vista publica' }
        : { etiquetaModo: 'Vista privada', titulo: 'Cargando vista' };
}
