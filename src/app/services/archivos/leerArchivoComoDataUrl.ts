/**
 * Lee un archivo local como data URL (para vistas previas) y entrega el resultado por callback.
 * Si la lectura falla no se invoca el callback, igual que en las pantallas que la usaban.
 */
export function leerArchivoComoDataUrl(file: Blob, alLeer: (dataUrl: string) => void): void {
    const reader = new FileReader();
    reader.onload = (event: ProgressEvent<FileReader>) => {
        alLeer(event.target?.result as string);
    };
    reader.readAsDataURL(file);
}
