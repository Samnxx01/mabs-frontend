/** Espera a que todos los pixeles esten listos antes de mostrar la imagen. */
export async function decodificarImagen(imagen: HTMLImageElement): Promise<void> {
    if (typeof imagen.decode === 'function') await imagen.decode();
    if (!imagen.complete || imagen.naturalWidth === 0) throw new Error('No se pudo cargar la imagen');
}
const pendientes = new Map<string, Promise<string>>();
export function precargarImagen(url: string): Promise<string> {
    const existente = pendientes.get(url);
    if (existente) return existente;
    const tarea = new Promise<string>((resolve, reject) => {
        const imagen = new Image();
        imagen.decoding = 'async';
        imagen.onload = () => { void decodificarImagen(imagen).then(() => resolve(url), reject); };
        imagen.onerror = () => reject(new Error('No se pudo cargar la imagen'));
        imagen.src = url;
    });
    pendientes.set(url, tarea);
    void tarea.catch(() => pendientes.delete(url));
    if (pendientes.size > 200) pendientes.delete(pendientes.keys().next().value!);
    return tarea;
}
