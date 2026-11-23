/** Media de productos: limites de archivos, lectura de duracion y sincronizacion HTTP, sin estado React. */
import productosService, { getProductoVentaRelacionId, type AdminProductoPayload, type BackendProductoActualizado } from '../productosService';
import { mediaRowId, type ProductRow } from './gestionProductosDatosService';
export type PendingProductMedia = {
    id: string;
    file: File;
    previewUrl: string;
    kind: 'image' | 'video';
    duration?: number;
};
/** Lee metadatos del navegador y libera la URL temporal tanto al cargar como al fallar. */
export const readVideoDuration = (file: File): Promise<number> => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(video.duration || 0);
    };
    video.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo leer la duracion del video.'));
    };
    video.src = url;
});
const errorMessage = (error: unknown, fallback: string) => error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
/** Imagen o video de categoria: maximo 10 segundos; no muestra notificaciones. */
export async function validarArchivoCategoria(file?: File, leerDuracion = readVideoDuration): Promise<{
    file: File;
    duracion?: number;
} | null> {
    if (!file)
        return null;
    if (file.type.startsWith('image/'))
        return { file };
    if (!file.type.startsWith('video/'))
        throw new Error('Selecciona una imagen o un video.');
    const duration = await leerDuracion(file);
    if (duration > 10)
        throw new Error('El video de la categoria debe durar maximo 10 segundos.');
    return { file, duracion: duration };
}
/** Selecciona archivos respetando cupos de imagenes, un video y duracion maxima de 30 segundos. */
export async function seleccionarMediaProducto(files: FileList | File[] | null | undefined, slots: number, videoSlotsInicial: number, MAX_PRODUCT_IMAGES: number, leerDuracion = readVideoDuration) {
    const list = Array.from(files || []);
    if (!list.length)
        return { accepted: [], errors: [] };
    const errors: string[] = [];
    let videoSlots = videoSlotsInicial;
    const accepted: PendingProductMedia[] = [];
    for (const file of list) {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        if (!isImage && !isVideo) {
            errors.push(`"${file.name}" no es imagen ni video válido.`);
            continue;
        }
        if (isImage) {
            if (slots - accepted.filter((item) => item.kind === 'image').length <= 0) {
                errors.push(`Máximo ${MAX_PRODUCT_IMAGES} imágenes por producto.`);
                break;
            }
            accepted.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                file,
                previewUrl: URL.createObjectURL(file),
                kind: 'image',
            });
            continue;
        }
        if (videoSlots <= 0 || accepted.some((item) => item.kind === 'video')) {
            errors.push('Solo se permite un video corto por producto.');
            continue;
        }
        try {
            const duration = await leerDuracion(file);
            if (duration > 30) {
                errors.push('El video debe durar máximo 30 segundos.');
                continue;
            }
            accepted.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                file,
                previewUrl: URL.createObjectURL(file),
                kind: 'video',
                duration,
            });
            videoSlots -= 1;
        }
        catch (error) {
            errors.push(errorMessage(error, 'No se pudo validar la duración del video.'));
        }
    }
    return { accepted, errors };
}
/** Elimina antes de subir y marca principal solo la primera imagen cuando no quedan imagenes existentes. */
export const syncProductMediaAfterSave = async (relacionId: string, pendingMedia: PendingProductMedia[], removedMediaIds: string[], media: ProductRow['media'] = []): Promise<void> => {
    for (const mediaId of removedMediaIds) {
        await productosService.eliminarMediaProductoVenta(mediaId);
    }
    const existingImages = (media || []).filter(item => item.tipo === 'image' && !removedMediaIds.includes(mediaRowId(item)));
    let markPrincipal = existingImages.length === 0;
    for (const item of pendingMedia) {
        if (item.kind === 'video') {
            await productosService.subirMediaProductoVenta(relacionId, item.file, {
                duracionSegundos: item.duration,
                principal: false,
            });
            continue;
        }
        await productosService.subirMediaProductoVenta(relacionId, item.file, {
            principal: markPrincipal,
        });
        markPrincipal = false;
    }
};
/** Persiste el producto y completa la sincronizacion de media antes de devolverlo al hook. */
export async function guardarProductoConMedia(modo: 'crear' | 'editar', id: string, payload: AdminProductoPayload, pendientes: PendingProductMedia[], eliminados: string[]): Promise<BackendProductoActualizado> {
    const producto = modo === 'crear' ? await productosService.crearProductoAdmin(payload) : await productosService.actualizarProductoAdmin(id, payload);
    const relacionId = getProductoVentaRelacionId(producto);
    if (relacionId && (pendientes.length || eliminados.length))
        await syncProductMediaAfterSave(relacionId, pendientes, eliminados, producto.productoVentaRelacion?.media || []);
    return producto;
}
